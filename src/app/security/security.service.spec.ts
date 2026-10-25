import {TestBed} from '@angular/core/testing';
import {HttpTestingController, provideHttpClientTesting} from "@angular/common/http/testing";
import {provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {Mocked, vi} from 'vitest';

import {SecurityService, USER_KEY} from './security.service';
import {MessageService} from '../message.service';
import {environment} from '../../environments/environment';
import {UserAccess} from '../generated/auth/model/userAccess';

describe('SecurityService', () => {
    let service: SecurityService;
    let httpMock: HttpTestingController;
    let messageService: Mocked<MessageService>;

    const apiUrl = environment.securityApiUrl;

    const user: UserAccess = {
        accessToken: 'token',
        userId: '1',
        roles: ['ADMIN'],
        perms: ['READ', 'WRITE']
    };

    beforeEach(() => {
        localStorage.removeItem(USER_KEY);
        messageService = {
            add: vi.fn(),
            getAll: vi.fn(),
            clear: vi.fn()
        } as unknown as Mocked<MessageService>;

        TestBed.configureTestingModule({
            imports: [],
            providers: [
                {provide: MessageService, useValue: messageService},
                provideHttpClient(withXhr(), withInterceptorsFromDi()),
                provideHttpClientTesting()
            ]
        });
        service = TestBed.inject(SecurityService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.removeItem(USER_KEY);
        vi.restoreAllMocks();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should restore the saved user on creation', async () => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            providers: [
                {provide: MessageService, useValue: messageService},
                provideHttpClient(withXhr(), withInterceptorsFromDi()),
                provideHttpClientTesting()
            ]
        });
        const restored = TestBed.inject(SecurityService);

        expect(restored.userValue).toEqual(user);
        expect(await firstValueFrom(restored.user)).toEqual(user);
    });

    it('should login and store the user', async () => {
        const promise = firstValueFrom(service.login('john', 'secret'));

        const req = httpMock.expectOne(`${apiUrl}/authenticate`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({username: 'john', password: 'secret'});
        expect(req.request.withCredentials).toBe(true);
        req.flush(user);

        expect(await promise).toEqual(user);
        expect(service.userValue).toEqual(user);
        expect(localStorage.getItem(USER_KEY)).toBe(JSON.stringify(user));
        expect(messageService.add).toHaveBeenCalledWith('user logged in', 'INFO');
    });

    it('should clear the user when login fails', () => {
        const apiError = {code: 401, type: 'AUTH', message: 'unauthorized'};
        let caught: unknown;

        service.login('john', 'wrong').subscribe({error: err => caught = err});

        httpMock.expectOne(`${apiUrl}/authenticate`).flush(
            {error: apiError},
            {status: 401, statusText: 'Unauthorized'}
        );

        expect(caught).toEqual(apiError);
        expect(service.userValue).toBeNull();
        expect(localStorage.getItem(USER_KEY)).toBeNull();
        expect(messageService.add).toHaveBeenCalledWith('code=401, type=AUTH, message=unauthorized', 'ERROR');
    });

    it('should refresh the user and store it', async () => {
        const promise = firstValueFrom(service.refresh());

        expect(service.userValue).toBeNull();

        const req = httpMock.expectOne(`${apiUrl}/authenticate/refresh`);
        expect(req.request.method).toBe('POST');
        req.flush(user);

        expect(await promise).toEqual(user);
        expect(service.userValue).toEqual(user);
        expect(localStorage.getItem(USER_KEY)).toBe(JSON.stringify(user));
        expect(messageService.add).toHaveBeenCalledWith('refreshed access token', 'INFO');
    });

    it('should return the current user observable when a refresh is already in progress', async () => {
        const first = firstValueFrom(service.refresh());
        let secondValue: UserAccess | null | undefined;
        service.refresh().subscribe(value => secondValue = value);

        expect(secondValue).toBeNull();

        httpMock.expectOne(`${apiUrl}/authenticate/refresh`).flush(user);

        expect(await first).toEqual(user);
    });

    it('should clear the user when refresh fails', () => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        let caught: unknown;

        service.refresh().subscribe({error: err => caught = err});
        httpMock.expectOne(`${apiUrl}/authenticate/refresh`).flush(
            {error: {code: 401, type: 'AUTH', message: 'unauthorized'}},
            {status: 401, statusText: 'Unauthorized'}
        );

        expect(caught).toEqual({code: 401, type: 'AUTH', message: 'unauthorized'});
        expect(service.userValue).toBeNull();
        expect(localStorage.getItem(USER_KEY)).toBeNull();
    });

    it('should logout and always clear the user', async () => {
        const promise = firstValueFrom(service.logout());

        const req = httpMock.expectOne(`${apiUrl}/authenticate/logout`);
        expect(req.request.method).toBe('POST');
        req.flush({message: 'bye'});

        expect(await promise).toEqual({message: 'bye'});
        expect(service.userValue).toBeNull();
        expect(localStorage.getItem(USER_KEY)).toBeNull();
        expect(messageService.add).toHaveBeenCalledWith('user logged out', 'INFO');
    });

    it('should clear the user even when logout fails', () => {
        let caught: unknown;

        service.logout().subscribe({error: err => caught = err});

        httpMock.expectOne(`${apiUrl}/authenticate/logout`).flush(
            {error: {code: 500, type: 'ERROR', message: 'failed'}},
            {status: 500, statusText: 'Server Error'}
        );

        expect(caught).toEqual({code: 500, type: 'ERROR', message: 'failed'});
        expect(service.userValue).toBeNull();
        expect(localStorage.getItem(USER_KEY)).toBeNull();
        expect(messageService.add).toHaveBeenCalledWith('user logged out', 'INFO');
    });
});
