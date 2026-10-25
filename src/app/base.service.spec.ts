import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Mocked, vi } from 'vitest';

import { BaseService, Pageable } from './base.service';
import { MessageService } from './message.service';

class TestService extends BaseService {
  constructor(messageService: MessageService) {
    super(messageService);
  }
}

describe('BaseService', () => {
  let service: TestService;
  let messageService: Mocked<MessageService>;

  beforeEach(() => {
    messageService = {
      add: vi.fn(),
      getAll: vi.fn(),
      clear: vi.fn()
    } as unknown as Mocked<MessageService>;

    TestBed.configureTestingModule({
      providers: [{ provide: MessageService, useValue: messageService }]
    });
    service = new TestService(messageService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should log a message with the given type', () => {
    service.log('a message', 'INFO');

    expect(messageService.add).toHaveBeenCalledWith('a message', 'INFO');
  });

  it('should log info messages', () => {
    service.info('info message');

    expect(messageService.add).toHaveBeenCalledWith('info message', 'INFO');
  });

  it('should log nested api errors and throw them', () => {
    const apiError = { code: 400, type: 'BAD_REQUEST', message: 'bad request' };
    const response = new HttpErrorResponse({ error: { error: apiError } });

    expect(() => service.error(response)).toThrow();

    expect(messageService.add).toHaveBeenCalledWith(
      'code=400, type=BAD_REQUEST, message=bad request',
      'ERROR'
    );
    try {
      service.error(response);
    } catch (thrown) {
      expect(thrown).toEqual(apiError);
    }
  });

  it('should log non nested api errors', () => {
    const apiError = { code: 500, type: 'INTERNAL', message: 'failure' };
    const response = new HttpErrorResponse({ error: apiError });

    expect(() => service.error(response)).toThrow();

    expect(messageService.add).toHaveBeenCalledWith(
      'code=500, type=INTERNAL, message=failure',
      'ERROR'
    );
  });
});

describe('Pageable', () => {
  it('should expose page, perPage and default sort', () => {
    const pageable = new Pageable(2, 20);

    expect(pageable.page).toBe(2);
    expect(pageable.perPage).toBe(20);
    expect(pageable.sort).toEqual([]);
  });

  it('should join sort options', () => {
    const pageable = new Pageable(0, 10, ['name,ASC', 'date,DESC']);

    expect(pageable.sortJoined()).toBe('&sort=name,ASC,&sort=date,DESC');
  });

  it('should return an empty string when there is no sort', () => {
    expect(new Pageable(0, 10).sortJoined()).toBe('');
  });
});
