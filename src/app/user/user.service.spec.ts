import {TestBed} from '@angular/core/testing';
import {HttpTestingController, provideHttpClientTesting} from "@angular/common/http/testing";
import {provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';
import {Mocked, vi} from 'vitest';

import {UserService} from './user.service';
import {MessageService} from '../message.service';
import {Pageable} from '../base.service';
import {environment} from '../../environments/environment';
import {UserRegistration} from '../generated/auth/model/userRegistration';
import {UserData} from '../generated/auth/model/userData';
import {PaginatedUsers} from '../generated/auth/model/paginatedUsers';

describe('UserService', () => {
    let service: UserService;
    let httpMock: HttpTestingController;
    let messageService: Mocked<MessageService>;

    const apiUrl = environment.securityApiUrl;

    const registration: UserRegistration = {
        username: 'john',
        password: 'secret',
        firstName: 'John',
        lastName: 'Doe'
    };

    const user: UserData = {
        id: '1',
        username: 'john',
        firstName: 'John',
        lastName: 'Doe',
        status: 'active'
    };

    const page: PaginatedUsers = {hasMore: false, total: 1, data: [user]};

    beforeEach(() => {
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
        service = TestBed.inject(UserService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        vi.restoreAllMocks();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should register a user', () => {
        let result: string | undefined;

        service.register(registration).subscribe(value => result = value);

        const req = httpMock.expectOne(`${apiUrl}/users`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(registration);
        expect(req.request.withCredentials).toBe(true);
        req.flush('registered');

        expect(result).toBe('registered');
        expect(messageService.add).toHaveBeenCalledWith('registered', 'INFO');
    });

    it('should get a user', () => {
        let result: UserData | undefined;

        service.getUser('1').subscribe(value => result = value);

        const req = httpMock.expectOne(`${apiUrl}/users/1`);
        expect(req.request.method).toBe('GET');
        req.flush(user);

        expect(result).toEqual(user);
        expect(messageService.add).toHaveBeenCalledWith('user retrieved: john', 'INFO');
    });

    it('should update a user', () => {
        const updated = {...user, firstName: 'Jane'};
        let result: UserData | undefined;

        service.updateUser('1', updated).subscribe(value => result = value);

        const req = httpMock.expectOne(`${apiUrl}/users/1`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual(updated);
        req.flush(updated);

        expect(result).toEqual(updated);
        expect(messageService.add).toHaveBeenCalledWith('user updated: john', 'INFO');
    });

    it('should get all users with filters', () => {
        let result: PaginatedUsers | undefined;

        service.getAllUsers(new Pageable(2, 10), 'john', 'John', 'Doe')
            .subscribe(value => result = value);

        const req = httpMock.expectOne(
            `${apiUrl}/users?page=2&perPage=10&username=john&firstName=John&lastName=Doe`
        );
        expect(req.request.method).toBe('GET');
        req.flush(page);

        expect(result).toEqual(page);
        expect(messageService.add).toHaveBeenCalledWith('1 user(s) retrieved', 'INFO');
    });

    it('should get all users without filters', () => {
        service.getAllUsers(new Pageable(0, 5)).subscribe();

        const req = httpMock.expectOne(`${apiUrl}/users?page=0&perPage=5`);
        req.flush(page);
    });

    it('should log and rethrow HTTP errors', () => {
        const apiError = {code: 404, type: 'NOT_FOUND', message: 'missing'};
        let caught: unknown;

        service.getUser('42').subscribe({error: err => caught = err});

        httpMock.expectOne(`${apiUrl}/users/42`).flush(
            {error: apiError},
            {status: 404, statusText: 'Not Found'}
        );

        expect(caught).toEqual(apiError);
        expect(messageService.add).toHaveBeenCalledWith(
            'code=404, type=NOT_FOUND, message=missing',
            'ERROR'
        );
    });
});
