import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Auth, withToken } from './auth';

const jwt = (secondsLeft: number) =>
  `h.${btoa(JSON.stringify({ exp: Date.now() / 1000 + secondsLeft }))}.s`;
const ada = { name: 'Ada', email: 'ada@example.com' };

describe('Auth', () => {
  let backend: HttpTestingController;
  let auth: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([withToken])),
        provideHttpClientTesting(),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
  });

  const session = (token: string) =>
    backend
      .expectOne('/auth/get-session')
      .flush({ user: ada }, { headers: { 'set-auth-jwt': token } });

  const callApi = () => {
    const errors: number[] = [];
    TestBed.inject(HttpClient)
      .get('/api/resolutions')
      .subscribe({ error: (e) => errors.push(e.status) });
    return errors;
  };

  const apiRequest = () => vi.waitFor(() => backend.expectOne('/api/resolutions'));

  it('reads the session once and reuses its token', async () => {
    const loaded = Promise.all([auth.load(), auth.load()]);
    const token = jwt(900);
    session(token);
    expect(await loaded).toEqual([ada, ada]);
    callApi();
    expect((await apiRequest()).request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  });

  it('renews a token that is about to expire', async () => {
    const loaded = auth.load();
    session(jwt(10));
    await loaded;
    callApi();
    const renewed = jwt(900);
    session(renewed);
    expect((await apiRequest()).request.headers.get('Authorization')).toBe(`Bearer ${renewed}`);
  });

  it('returns to the sign-in page when the session has ended', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const errors = callApi();
    backend.expectOne('/auth/get-session').flush(null);
    (await apiRequest()).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(errors).toEqual([401]);
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
