package app.resolutions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.Ed25519Signer;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.OctetKeyPair;
import com.nimbusds.jose.jwk.gen.OctetKeyPairGenerator;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.BadJwtException;

class NeonAuthJwtDecoderTests {

    private static final String ORIGIN = "https://auth.example.com";

    private final OctetKeyPair key = key("current");
    private final NeonAuthJwtDecoder decoder =
            new NeonAuthJwtDecoder(new ImmutableJWKSet<>(new JWKSet(key.toPublicJWK())), ORIGIN);

    @Test
    void acceptsNeonAuthTokens() throws Exception {
        var jwt = decoder.decode(token(key, ORIGIN, ORIGIN, 900));
        assertThat(jwt.getSubject()).isEqualTo("user-1");
        assertThat(jwt.getExpiresAt()).isAfter(Instant.now());
    }

    @Test
    void rejectsOtherTokens() throws Exception {
        assertRejected(token(key("current"), ORIGIN, ORIGIN, 900)); // another key under the same id
        assertRejected(token(key("unknown"), ORIGIN, ORIGIN, 900));
        assertRejected(token(key, "https://evil.example.com", ORIGIN, 900));
        assertRejected(token(key, ORIGIN, "https://other.example.com", 900));
        assertRejected(token(key, ORIGIN, ORIGIN, -900));
        assertRejected("not-a-token");

        var symmetric = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.HS256).keyID("current").build(),
                claims(ORIGIN, ORIGIN, 900));
        symmetric.sign(new MACSigner(key.getDecodedX()));
        assertRejected(symmetric.serialize());
    }

    private void assertRejected(String token) {
        assertThatExceptionOfType(BadJwtException.class).isThrownBy(() -> decoder.decode(token));
    }

    private static String token(OctetKeyPair key, String issuer, String audience, int secondsLeft) throws Exception {
        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.EdDSA).keyID(key.getKeyID()).build(),
                claims(issuer, audience, secondsLeft));
        jwt.sign(new Ed25519Signer(key));
        return jwt.serialize();
    }

    private static JWTClaimsSet claims(String issuer, String audience, int secondsLeft) {
        return new JWTClaimsSet.Builder().subject("user-1").issuer(issuer).audience(audience)
                .issueTime(new Date())
                .expirationTime(Date.from(Instant.now().plusSeconds(secondsLeft))).build();
    }

    private static OctetKeyPair key(String id) {
        try {
            return new OctetKeyPairGenerator(Curve.Ed25519).keyID(id).generate();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
