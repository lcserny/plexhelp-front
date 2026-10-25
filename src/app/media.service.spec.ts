import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { Mocked, vi } from 'vitest';

import { MediaService } from './media.service';
import { MessageService } from './message.service';
import { Pageable } from './base.service';
import { environment } from '../environments/environment';
import { MediaFileGroup } from './generated/commander/model/mediaFileGroup';
import { MediaFileType } from './generated/commander/model/mediaFileType';
import { RenamedMediaOptions } from './generated/commander/model/renamedMediaOptions';
import { MediaDescriptionData } from './generated/commander/model/mediaDescriptionData';
import { MediaMoveError } from './generated/commander/model/mediaMoveError';

describe('MediaService', () => {
  let service: MediaService;
  let httpMock: HttpTestingController;
  let messageService: Mocked<MessageService>;

  const apiUrl = environment.commanderApiUrl;

  const group: MediaFileGroup = {path: '/media', name: 'Movie', videos: ['movie.mkv']};
  const description: MediaDescriptionData = {title: 'Movie', date: '2020', cast: ['Actor']};
  const options: RenamedMediaOptions = {origin: 'DISK', mediaDescriptions: [description]};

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
    service = TestBed.inject(MediaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should search media', () => {
    let result: MediaFileGroup[] | undefined;

    service.searchMedia().subscribe(value => result = value);

    const req = httpMock.expectOne(`${apiUrl}/media-searches`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Content-Type')).toBe('application/json');
    expect(req.request.withCredentials).toBe(true);
    req.flush([group]);

    expect(result).toEqual([group]);
    expect(messageService.add).toHaveBeenCalledWith('search for media files returned 1 files', 'INFO');
  });

  it('should search downloaded media with a date', () => {
    service.searchDownloadedMedia(new Date(2020, 0, 15), true, ['movie']).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/media-downloads`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      downloaded: true,
      names: ['movie'],
      date: {year: 2020, month: 0, day: 15}
    });
    req.flush([]);
  });

  it('should search downloaded media without optional filters', () => {
    service.searchDownloadedMedia().subscribe();

    const req = httpMock.expectOne(`${apiUrl}/media-downloads`);
    expect(req.request.body).toEqual({downloaded: undefined, names: undefined});
    req.flush([]);
  });

  it('should search paginated downloaded media', () => {
    const date = new Date(2020, 0, 15);
    service.searchPaginatedDownloadedMedia(new Pageable(1, 20, ['name,ASC']), date, false, 'movie').subscribe();

    const req = httpMock.expectOne(
      `${apiUrl}/media-downloads/paginated?page=1&size=20&sort=name,ASC`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      downloaded: false,
      names: ['movie'],
      date: {year: 2020, month: 1, day: 15}
    });
    req.flush({content: [], page: {size: 20, number: 1, totalElements: 0, totalPages: 0}});
  });

  it('should search paginated media with an empty name list', () => {
    service.searchPaginatedDownloadedMedia(new Pageable(0, 10)).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/media-downloads/paginated?page=0&size=10`);
    expect(req.request.body).toEqual({downloaded: undefined, names: []});
    req.flush({content: [], page: {size: 10, number: 0, totalElements: 0, totalPages: 0}});
  });

  it('should generate name options', () => {
    let result: RenamedMediaOptions | undefined;

    service.generateNameOptions('Movie', MediaFileType.Movie).subscribe(value => result = value);

    const req = httpMock.expectOne(`${apiUrl}/media-renames`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({name: 'Movie', type: 'MOVIE'});
    req.flush(options);

    expect(result).toEqual(options);
    expect(messageService.add).toHaveBeenCalledWith(
      'generated media options for Movie with type MOVIE and origin DISK',
      'INFO'
    );
  });

  it('should move all media and log errors returned by the API', () => {
    const errors: MediaMoveError[] = [{mediaPath: '/media/movie.mkv', error: 'cannot move'}];
    let result: MediaMoveError[] | undefined;

    service.moveAllMedia([group], MediaFileType.Tv, description).subscribe(value => result = value);

    const req = httpMock.expectOne(`${apiUrl}/media-moves/all`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual([{fileGroup: group, type: 'TV', mediaDesc: description}]);
    req.flush(errors);

    expect(result).toEqual(errors);
    expect(messageService.add).toHaveBeenCalledWith(
      'moved media failed: cannot move for /media/movie.mkv',
      'ERROR'
    );
    expect(messageService.add).toHaveBeenCalledWith('moved all media with type TV', 'INFO');
  });

  it('should log and rethrow HTTP errors', () => {
    const apiError = {code: 400, type: 'BAD', message: 'bad'};
    let caught: unknown;

    service.searchMedia().subscribe({error: err => caught = err});

    httpMock.expectOne(`${apiUrl}/media-searches`).flush(
      {error: apiError},
      {status: 400, statusText: 'Bad Request'}
    );

    expect(caught).toEqual(apiError);
    expect(messageService.add).toHaveBeenCalledWith('code=400, type=BAD, message=bad', 'ERROR');
  });
});
