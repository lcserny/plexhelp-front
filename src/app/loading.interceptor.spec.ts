import { TestBed } from '@angular/core/testing';
import { HttpEvent, HttpHandler, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { Mocked, vi } from 'vitest';

import { LoadingInterceptor } from './loading.interceptor';
import { LoadingService } from './loading.service';

describe('LoadingInterceptor', () => {
  let interceptor: LoadingInterceptor;
  let loadingService: Mocked<LoadingService>;
  let request: HttpRequest<unknown>;
  let next: Mocked<HttpHandler>;

  beforeEach(() => {
    loadingService = {
      setLoading: vi.fn(),
      setPinnedLoading: vi.fn(),
      getLoading: vi.fn()
    } as unknown as Mocked<LoadingService>;

    TestBed.configureTestingModule({
      providers: [
        LoadingInterceptor,
        { provide: LoadingService, useValue: loadingService }
      ]
    });

    interceptor = TestBed.inject(LoadingInterceptor);
    request = new HttpRequest('GET', '/test');
    next = {
      handle: vi.fn().mockReturnValue(of(new HttpResponse()))
    } as unknown as Mocked<HttpHandler>;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });

  it('should enable loading when a request starts', () => {
    interceptor.intercept(request, next).subscribe();

    expect(loadingService.setLoading).toHaveBeenCalledWith(true);
    expect(next.handle).toHaveBeenCalledWith(request);
  });

  it('should disable loading when the request finishes', () => {
    interceptor.intercept(request, next).subscribe();

    expect(loadingService.setLoading).toHaveBeenLastCalledWith(false);
  });

  it('should keep loading while there are pending requests', () => {
    const first = interceptor.intercept(request, next);
    const second = interceptor.intercept(request, next);

    expect(loadingService.setLoading).toHaveBeenCalledTimes(2);

    first.subscribe();

    expect(loadingService.setLoading).toHaveBeenCalledTimes(2);
    expect(loadingService.setLoading).not.toHaveBeenCalledWith(false);

    second.subscribe();

    expect(loadingService.setLoading).toHaveBeenCalledTimes(3);
    expect(loadingService.setLoading).toHaveBeenLastCalledWith(false);
  });

  it('should disable loading when a request fails', () => {
    next.handle.mockReturnValue(throwError(() => new Error('failed')));

    interceptor.intercept(request, next).subscribe({ error: () => {} });

    expect(loadingService.setLoading).toHaveBeenLastCalledWith(false);
  });

  it('should propagate the request events', () => {
    const response = new HttpResponse({ status: 200 });
    next.handle.mockReturnValue(of(response));
    let received: HttpEvent<unknown> | undefined;

    interceptor.intercept(request, next).subscribe(event => received = event);

    expect(received).toBe(response);
  });
});
