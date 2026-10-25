import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Location} from '@angular/common';
import {Router} from '@angular/router';
import {MatBottomSheet} from '@angular/material/bottom-sheet';
import {MatSnackBar, MatSnackBarModule} from '@angular/material/snack-bar';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {FormsModule} from '@angular/forms';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {of, throwError} from 'rxjs';
import {Mocked, vi} from 'vitest';

import {
    MediaDetailComponent,
    GEN_OPTS_FAILED_KEY,
    MOVE_FAILED_KEY,
    MOVE_PARTIAL_KEY,
    MOVE_SUCCESS_KEY
} from './media-detail.component';
import {MediaService} from '../media.service';
import {MediaFileGroup} from '../generated/commander/model/mediaFileGroup';
import {RenamedMediaOptions} from '../generated/commander/model/renamedMediaOptions';
import {MediaDescriptionData} from '../generated/commander/model/mediaDescriptionData';

describe('MediaDetailComponent', () => {
    let component: MediaDetailComponent;
    let fixture: ComponentFixture<MediaDetailComponent>;
    let router: Mocked<Router>;
    let location: Mocked<Location>;
    let mediaService: Mocked<MediaService>;
    let bottomSheet: Mocked<MatBottomSheet>;
    let snackBar: Mocked<MatSnackBar>;
    let translateService: TranslateService;

    let groups: MediaFileGroup[];

    const options: RenamedMediaOptions = {
        origin: 'DISK',
        mediaDescriptions: [{title: 'Renamed', date: '2020'}]
    };

    const description: MediaDescriptionData = {title: 'Renamed', date: '2020'};

    function setupWithDefaultGroups(): void {
        router = {
            currentNavigation: vi.fn().mockReturnValue({extras: {state: {items: groups}}})
        } as unknown as Mocked<Router>;
        location = {back: vi.fn()} as unknown as Mocked<Location>;
        mediaService = {
            generateNameOptions: vi.fn(),
            moveAllMedia: vi.fn()
        } as unknown as Mocked<MediaService>;
        bottomSheet = {open: vi.fn()} as unknown as Mocked<MatBottomSheet>;
        snackBar = {open: vi.fn()} as unknown as Mocked<MatSnackBar>;

        TestBed.configureTestingModule({
            declarations: [MediaDetailComponent],
            imports: [
                MatSnackBarModule, MatButtonModule, MatButtonToggleModule,
                MatFormFieldModule, MatInputModule, FormsModule,
                NoopAnimationsModule, TranslateModule.forRoot()
            ],
            providers: [
                {provide: Router, useValue: router},
                {provide: Location, useValue: location},
                {provide: MediaService, useValue: mediaService},
                {provide: MatBottomSheet, useValue: bottomSheet},
                {provide: MatSnackBar, useValue: snackBar}
            ]
        });

        translateService = TestBed.inject(TranslateService);
        vi.spyOn(translateService, 'instant').mockImplementation(key => key);

        fixture = TestBed.createComponent(MediaDetailComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    function setup(navigationState: {items: MediaFileGroup[]} | null): void {
        groups = [
            {path: '/media', name: 'Movie', videos: ['a.mkv'], season: 2},
            {path: '/media', name: 'Movie', videos: ['b.mkv'], season: 2}
        ];
        router = {
            currentNavigation: vi.fn().mockReturnValue(
                navigationState ? {extras: {state: navigationState}} : null
            )
        } as unknown as Mocked<Router>;
        location = {back: vi.fn()} as unknown as Mocked<Location>;
        mediaService = {
            generateNameOptions: vi.fn(),
            moveAllMedia: vi.fn()
        } as unknown as Mocked<MediaService>;
        bottomSheet = {
            open: vi.fn()
        } as unknown as Mocked<MatBottomSheet>;
        snackBar = {
            open: vi.fn()
        } as unknown as Mocked<MatSnackBar>;

        TestBed.configureTestingModule({
            declarations: [MediaDetailComponent],
            imports: [
                MatSnackBarModule,
                MatButtonModule,
                MatButtonToggleModule,
                MatFormFieldModule,
                MatInputModule,
                FormsModule,
                NoopAnimationsModule,
                TranslateModule.forRoot()
            ],
            providers: [
                {provide: Router, useValue: router},
                {provide: Location, useValue: location},
                {provide: MediaService, useValue: mediaService},
                {provide: MatBottomSheet, useValue: bottomSheet},
                {provide: MatSnackBar, useValue: snackBar}
            ]
        });

        translateService = TestBed.inject(TranslateService);
        vi.spyOn(translateService, 'instant').mockImplementation(key => key);

        fixture = TestBed.createComponent(MediaDetailComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    beforeEach(() => {
        groups = [
            {path: '/media', name: 'Movie', videos: ['a.mkv'], season: 2},
            {path: '/media', name: 'Movie', videos: ['b.mkv'], season: 2}
        ];
        setupWithDefaultGroups();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize the media groups from the navigation state', () => {
        expect(component.allMediaFileGroups).toEqual(groups);
        expect(component.mainMediaFileGroup).toEqual(groups[0]);
        expect(component.season).toBe('2');
    });

    it('should build the group text when there are multiple groups', () => {
        expect(component.groupText).toContain('+1');
        expect(translateService.instant).toHaveBeenCalledWith('other media');
    });

    it('should render the main media name and files', () => {
        const text = fixture.nativeElement.textContent;

        expect(text).toContain('Movie');
        expect(text).toContain('a.mkv');
        expect(text).toContain('b.mkv');
    });

    it('should handle a missing navigation state', () => {
        TestBed.resetTestingModule();
        setup(null);
        const emptyFixture = TestBed.createComponent(MediaDetailComponent);
        const empty = emptyFixture.componentInstance;

        expect(empty.allMediaFileGroups).toEqual([]);
        expect(empty.mainMediaFileGroup).toBeUndefined();
        expect(empty.groupText).toBe('');
    });

    it('should only add group text for a single group', () => {
        TestBed.resetTestingModule();
        setup({items: [groups[0]]});
        const singleFixture = TestBed.createComponent(MediaDetailComponent);
        const single = singleFixture.componentInstance;

        expect(single.groupText).toBe('');
    });

    it('should go back', () => {
        component.goBack();

        expect(location.back).toHaveBeenCalled();
    });

    it('should set the season', () => {
        component.setSeason('4');

        expect(component.season).toBe('4');
    });

    it('should generate name options and open the options sheet', () => {
        mediaService.generateNameOptions.mockReturnValue(of(options));
        bottomSheet.open.mockReturnValue({
            afterDismissed: () => of(description)
        } as any);

        component.generateName('Movie', 'TV');

        expect(mediaService.generateNameOptions).toHaveBeenCalledWith('Movie', 'TV');
        expect(component.type).toBe('TV');
        expect(bottomSheet.open).toHaveBeenCalledWith(
            expect.anything(),
            {data: options}
        );
        expect(component.mediaDescription).toEqual(description);
        expect(component.finalName).toBe('Renamed (2020)');
    });

    it('should use the title alone when the description has no date', () => {
        bottomSheet.open.mockReturnValue({
            afterDismissed: () => of({title: 'Renamed'} as MediaDescriptionData)
        } as any);

        component.handleOptionsSheet(options);

        expect(component.finalName).toBe('Renamed');
    });

    it('should ignore an empty description selection', () => {
        bottomSheet.open.mockReturnValue({
            afterDismissed: () => of(undefined)
        } as any);

        component.handleOptionsSheet(options);

        expect(component.finalName).toBeUndefined();
        expect(component.mediaDescription).toBeUndefined();
    });

    it('should show an error when generating name options fails', () => {
        mediaService.generateNameOptions.mockReturnValue(throwError(() => new Error('failed')));

        component.generateName('Movie', 'MOVIE');

        expect(snackBar.open).toHaveBeenCalledWith(
            GEN_OPTS_FAILED_KEY,
            'close',
            {duration: 3000}
        );
    });

    it('should move all media and go back on success', () => {
        mediaService.moveAllMedia.mockReturnValue(of([]));
        component.allMediaFileGroups = groups;
        component.finalName = 'Final';
        component.type = 'TV';
        component.season = '3';
        component.mediaDescription = description;
        const goBackSpy = vi.spyOn(component, 'goBack').mockImplementation(() => {});

        component.moveMedia();

        expect(groups.every(group => group.name === 'Final')).toBe(true);
        expect(groups.every(group => group.season === 3)).toBe(true);
        expect(mediaService.moveAllMedia).toHaveBeenCalledWith(groups, 'TV', description);
        expect(snackBar.open).toHaveBeenCalledWith(MOVE_SUCCESS_KEY, 'close', {duration: 3000});
        expect(goBackSpy).toHaveBeenCalled();
    });

    it('should show a partial move message when there are errors', () => {
        mediaService.moveAllMedia.mockReturnValue(of([{mediaPath: '/a.mkv', error: 'failed'}]));
        component.allMediaFileGroups = groups;
        component.finalName = 'Final';
        component.type = 'MOVIE';
        component.mediaDescription = description;
        const goBackSpy = vi.spyOn(component, 'goBack').mockImplementation(() => {});

        component.moveMedia();

        expect(snackBar.open).toHaveBeenCalledWith(MOVE_PARTIAL_KEY, 'close', {duration: 3000});
        expect(goBackSpy).not.toHaveBeenCalled();
    });

    it('should show a failure message when moving media fails', () => {
        mediaService.moveAllMedia.mockReturnValue(throwError(() => new Error('failed')));
        component.allMediaFileGroups = groups;
        component.finalName = 'Final';
        component.type = 'MOVIE';
        component.mediaDescription = description;

        component.moveMedia();

        expect(snackBar.open).toHaveBeenCalledWith(MOVE_FAILED_KEY, 'close', {duration: 3000});
    });
});
