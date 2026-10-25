import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Mocked, vi } from 'vitest';

import { ShutdownService } from './shutdown.service';
import { MessageService } from './message.service';
import { environment } from '../environments/environment';
import { CommandResponse } from './generated/commander/model/commandResponse';

describe('ShutdownService', () => {
  let service: ShutdownService;
  let httpMock: HttpTestingController;
  let messageService: Mocked<MessageService>;

  const apiUrl = environment.commanderApiUrl;
  const success: CommandResponse = {status: 'SUCCESS'};
  const failed: CommandResponse = {status: 'FAILED'};
  const notFound: CommandResponse = {status: 'NOT_FOUND'};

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
    service = TestBed.inject(ShutdownService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should shutdown the server', async () => {
    const promise = firstValueFrom(service.shutdown(5));

    const req = httpMock.expectOne(`${apiUrl}/commands`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({name: 'shutdown', params: ['5']});
    req.flush(success);

    expect(await promise).toEqual(success);
    expect(messageService.add).toHaveBeenCalledWith('shutting down server in 5 minutes', 'INFO');
  });

  it('should reboot the server', async () => {
    const promise = firstValueFrom(service.reboot(10));

    const req = httpMock.expectOne(`${apiUrl}/commands`);
    expect(req.request.body).toEqual({name: 'reboot', params: ['10']});
    req.flush(success);

    expect(await promise).toEqual(success);
    expect(messageService.add).toHaveBeenCalledWith('reboot server in 10 minutes', 'INFO');
  });

  it('should sleep the server', async () => {
    const promise = firstValueFrom(service.sleep(2));

    const req = httpMock.expectOne(`${apiUrl}/commands`);
    expect(req.request.body).toEqual({name: 'sleep', params: ['2']});
    req.flush(success);

    expect(await promise).toEqual(success);
    expect(messageService.add).toHaveBeenCalledWith('sleep server in 2 minutes', 'INFO');
  });

  it('should restart a service', async () => {
    const promise = firstValueFrom(service.restartService(3, 'plex'));

    const req = httpMock.expectOne(`${apiUrl}/commands`);
    expect(req.request.body).toEqual({name: 'restart-service', params: ['3', 'plex']});
    req.flush(success);

    expect(await promise).toEqual(success);
    expect(messageService.add).toHaveBeenCalledWith('service plex restart in 3 minutes', 'INFO');
  });

  it('should throw when a command fails', () => {
    let caught: unknown;

    service.shutdown(1).subscribe({error: err => caught = err});
    httpMock.expectOne(`${apiUrl}/commands`).flush(failed);

    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toBeDefined();
  });

  it('should throw when a command is not found', () => {
    let caught: unknown;

    service.reboot(1).subscribe({error: err => caught = err});
    httpMock.expectOne(`${apiUrl}/commands`).flush(notFound);

    expect(caught).toBeInstanceOf(Error);
  });

  it('should log and rethrow HTTP errors', () => {
    const apiError = {code: 500, type: 'ERROR', message: 'failed'};
    let caught: unknown;

    service.sleep(1).subscribe({error: err => caught = err});
    httpMock.expectOne(`${apiUrl}/commands`).flush(
      {error: apiError},
      {status: 500, statusText: 'Server Error'}
    );

    expect(caught).toEqual(apiError);
    expect(messageService.add).toHaveBeenCalledWith('code=500, type=ERROR, message=failed', 'ERROR');
  });

  it('should return true when the server responds to a ping', async () => {
    const promise = firstValueFrom(service.ping());

    const req = httpMock.expectOne(`${apiUrl}/ping`);
    expect(req.request.method).toBe('GET');
    req.flush(null);

    expect(await promise).toBe(true);
  });

  it('should return false when the ping fails', async () => {
    const promise = firstValueFrom(service.ping());

    httpMock.expectOne(`${apiUrl}/ping`).flush(
      null,
      {status: 500, statusText: 'Server Error'}
    );

    expect(await promise).toBe(false);
  });
});
