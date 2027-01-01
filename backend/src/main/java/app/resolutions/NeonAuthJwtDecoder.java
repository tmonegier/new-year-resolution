package app.resolutions;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.crypto.Ed25519Verifier;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKMatcher;
import com.nimbusds.jose.jwk.JWKSelector;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jwt.SignedJWT;
import java.text.ParseException;
import java.util.List;
import java.util.Map;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.MappedJwtClaimSetConverter;

/** Neon Auth signs with EdDSA (Ed25519), which Spring's own NimbusJwtDecoder doesn't support. */
class NeonAuthJwtDecoder implements JwtDecoder {

    private final JWKSource<SecurityContext> keys;
    private final OAuth2TokenValidator<Jwt> validator;
    private final MappedJwtClaimSetConverter claims = MappedJwtClaimSetConverter.withDefaults(Map.of());

    /** @param origin scheme and host of the Neon Auth address, which is both the issuer and the audience */
    NeonAuthJwtDecoder(JWKSource<SecurityContext> keys, String origin) {
        this.keys = keys;
        this.validator = JwtValidators.createDefaultWithValidators(
                new JwtIssuerValidator(origin),
                new JwtAudienceValidator(origin));
    }

    @Override
    public Jwt decode(String token) throws JwtException {
        Jwt jwt;
        try {
            SignedJWT signed = SignedJWT.parse(token);
            if (!hasValidSignature(signed)) {
                throw new BadJwtException("Invalid signature");
            }
            var claimSet = signed.getJWTClaimsSet();
            Map<String, Object> converted = claims.convert(claimSet.getClaims());
            jwt = Jwt.withTokenValue(token)
                    .headers(headers -> headers.putAll(signed.getHeader().toJSONObject()))
                    .claims(all -> all.putAll(converted))
                    .build();
        } catch (ParseException | IllegalArgumentException e) {
            throw new BadJwtException("Malformed token", e);
        } catch (JOSEException e) {
            throw new JwtException("Could not check the token's signature", e);
        }
        var result = validator.validate(jwt);
        if (result.hasErrors()) {
            throw new JwtValidationException("Invalid token", result.getErrors());
        }
        return jwt;
    }

    private boolean hasValidSignature(SignedJWT token) throws JOSEException {
        if (!JWSAlgorithm.EdDSA.equals(token.getHeader().getAlgorithm())) return false;
        var matcher = new JWKMatcher.Builder()
                .keyID(token.getHeader().getKeyID())
                .curve(Curve.Ed25519)
                .build();
        List<JWK> candidates = keys.get(new JWKSelector(matcher), null);
        for (JWK key : candidates) {
            if (token.verify(new Ed25519Verifier(key.toOctetKeyPair().toPublicJWK()))) return true;
        }
        return false;
    }
}
