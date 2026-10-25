import {TestBed} from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { Mocked, vi } from 'vitest';

import { MagnetService } from './magnet.service';
import { MessageService } from '../message.service';
import { Pageable } from '../base.service';
import { environment } from '../../environments/environment';
import { PaginatedMagnets } from '../generated/commander/model/paginatedMagnets';
import { MagnetData } from '../generated/commander/model/magnetData';

describe('MagnetService', () => {
    let service: MagnetService;
    let httpMock: HttpTestingController;
    let messageService: Mocked<MessageService>;

    const apiUrl = environment.commanderApiUrl;

    const magnet: MagnetData = {
        name: 'Magnet',
        hash: 'abc',
        url: 'magnet:?xt=abc',
        dateAdded: '1700000000'
    };

    const page: PaginatedMagnets = {
        content: [magnet],
        page: {size: 10, number: 0, totalElements: 1, totalPages: 1}
    };

    beforeEach(() => {
        messageService = {
            add: vi.fn(),
            getAll: vi.fn(),
            clear: vi.fn()
        } as unknown as Mocked<MessageService>;

        TestBed.configureTestingModule({
            imports: [],
            providers: [
                { provide: MessageService, useValue: messageService },
                provideHttpClient(withXhr(), withInterceptorsFromDi()),
                provideHttpClientTesting()
            ]
        });
        service = TestBed.inject(MagnetService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        vi.restoreAllMocks();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should get all magnets with paging and sorting', () => {
        let result: PaginatedMagnets | undefined;

        service.getAllMagnets(new Pageable(2, 20, ['name,ASC'])).subscribe(value => result = value);

        const req = httpMock.expectOne(r =>
            r.method === 'GET' &&
            r.url === `${apiUrl}/magnets?page=2&size=20&sort=name,ASC`
        );
        expect(req.request.withCredentials).toBe(true);
        expect(req.request.headers.get('Content-Type')).toBe('plain/text');
        req.flush(page);

        expect(result).toEqual(page);
        expect(messageService.add).toHaveBeenCalledWith('1 magnet(s) retrieved', 'INFO');
    });

    it('should filter magnets by name', () => {
        service.getAllMagnets(new Pageable(0, 10), 'ubuntu').subscribe();

        const req = httpMock.expectOne(`${apiUrl}/magnets?page=0&size=10&name=ubuntu`);
        req.flush(page);
    });

    it('should add a magnet as plain text', () => {
        let result: MagnetData | undefined;

        service.addMagnet('magnet:?xt=abc').subscribe(value => result = value);

        const req = httpMock.expectOne(`${apiUrl}/magnets`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toBe('magnet:?xt=abc');
        expect(req.request.headers.get('Content-Type')).toBe('plain/text');
        req.flush(magnet);

        expect(result).toEqual(magnet);
        expect(messageService.add).toHaveBeenCalledWith('added magnet magnet:?xt=abc', 'INFO');
    });

    it('should truncate long magnet links in the info message', () => {
        const longLink = 'm'.repeat(100);

        service.addMagnet(longLink).subscribe();
        httpMock.expectOne(`${apiUrl}/magnets`).flush(magnet);

        expect(messageService.add).toHaveBeenCalledWith(`added magnet ${'m'.repeat(50)}`, 'INFO');
    });

    it('should log and rethrow errors when getting magnets', () => {
        const apiError = { code: 500, type: 'ERROR', message: 'failed' };
        let caught: unknown;

        service.getAllMagnets(new Pageable(0, 10)).subscribe({ error: err => caught = err });

        httpMock.expectOne(r => r.url.includes('/magnets')).flush(
            { error: apiError },
            { status: 500, statusText: 'Server Error' }
        );

        expect(caught).toEqual(apiError);
        expect(messageService.add).toHaveBeenCalledWith(
            'code=500, type=ERROR, message=failed',
            'ERROR'
        );
    });
});
