import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, Router} from "@angular/router";
import {TranslateModule} from "@ngx-translate/core";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";
import {MatFormFieldModule} from "@angular/material/form-field";
import {MatIconModule} from "@angular/material/icon";
import {MatSelectModule} from "@angular/material/select";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {MatInputModule} from "@angular/material/input";
import {of} from "rxjs";
import {Mocked, vi} from "vitest";

import {MovedMediaSearchComponent} from './search.component';
import {MovedMediaService, MovedMediaView, sortOptions} from "../moved-media.service";

describe('MovedMediaSearchComponent', () => {
    let component: MovedMediaSearchComponent;
    let fixture: ComponentFixture<MovedMediaSearchComponent>;
    let movedMediaService: Mocked<MovedMediaService>;

    const movie: MovedMediaView = {
        id: '1', type: 'MOVIE' as any, season: undefined, episode: undefined,
        posterUrl: '/poster.jpg', title: 'Alpha', date: new Date('2020-01-01'),
        description: 'desc', cast: ['Actor']
    };

    const tv: MovedMediaView = {
        id: '2', type: 'TV' as any, season: 1, episode: 1,
        posterUrl: '/tv.jpg', title: 'Show', date: new Date('2020-02-01'),
        description: 'desc2', cast: ['Actor2']
    };

    beforeEach(async () => {
        movedMediaService = {
            refreshMovedMedia: vi.fn().mockResolvedValue(undefined),
            getAllMovedMedia: vi.fn().mockReturnValue([movie]),
            generateTitle: vi.fn().mockImplementation((media: MovedMediaView) => media.title)
        } as unknown as Mocked<MovedMediaService>;

        await TestBed.configureTestingModule({
            declarations: [MovedMediaSearchComponent],
            imports: [
                TranslateModule.forRoot(),
                FormsModule,
                MatInputModule,
                NoopAnimationsModule,
                MatFormFieldModule,
                MatIconModule,
                MatSelectModule
            ],
            providers: [
                {provide: MovedMediaService, useValue: movedMediaService},
                {provide: ActivatedRoute, useValue: {params: of({})}},
                {provide: Router, useValue: {navigate: vi.fn()}}
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MovedMediaSearchComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load media on init', async () => {
        await fixture.whenStable();

        expect(movedMediaService.refreshMovedMedia).toHaveBeenCalled();
        expect(movedMediaService.getAllMovedMedia).toHaveBeenCalledWith(sortOptions[0]);
        expect(component.movedMediaList).toEqual([movie]);
    });

    it('should expose sort options', () => {
        expect(component.sortOptions).toEqual(sortOptions);
        expect(component.selectedSort).toEqual(sortOptions[0]);
    });

    it('should generate titles', () => {
        expect(component.generateTitle(movie)).toBe('Alpha');
        expect(movedMediaService.generateTitle).toHaveBeenCalledWith(movie);
    });

    it('should refresh media and clear the search text', async () => {
        component.searchText = 'test';
        movedMediaService.getAllMovedMedia.mockReturnValue([tv]);

        await component.refreshMedia();

        expect(component.searchText).toBe('');
        expect(movedMediaService.refreshMovedMedia).toHaveBeenCalled();
        expect(component.movedMediaList).toEqual([tv]);
    });

    it('should change sort and refresh', async () => {
        const newSort = sortOptions[1];

        await component.onSortChange({value: newSort} as any);

        expect(component.selectedSort).toBe(newSort);
        expect(movedMediaService.refreshMovedMedia).toHaveBeenCalled();
        expect(movedMediaService.getAllMovedMedia).toHaveBeenCalledWith(newSort);
    });

    it('should filter when search text is at least three characters', async () => {
        component.searchText = 'alp';

        await component.filterMedia();

        expect(movedMediaService.refreshMovedMedia).toHaveBeenCalled();
        expect(movedMediaService.getAllMovedMedia).toHaveBeenCalledWith(sortOptions[0], 'alp');
    });

    it('should refresh when search text is cleared', async () => {
        component.searchText = '';

        await component.filterMedia();

        expect(movedMediaService.refreshMovedMedia).toHaveBeenCalled();
    });

    it('should not search when text is too short', async () => {
        component.searchText = 'ab';
        vi.clearAllMocks();

        await component.filterMedia();

        expect(movedMediaService.refreshMovedMedia).not.toHaveBeenCalled();
        expect(movedMediaService.getAllMovedMedia).not.toHaveBeenCalled();
    });

    it('should generate movie and tv links', () => {
        expect(component.generateLink(movie)).toBe('/moved-media/detail/1');
        expect(component.generateLink(tv)).toBe('/moved-media/tv-show/2');
    });

    it('should render the search input and sort select', () => {
        expect(fixture.nativeElement.querySelector('#search-input')).toBeTruthy();
        expect(fixture.nativeElement.querySelector('#sort-select')).toBeTruthy();
        expect(fixture.nativeElement.querySelector('#search-btn')).toBeTruthy();
    });
});
