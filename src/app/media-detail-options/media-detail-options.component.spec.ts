import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Mocked, vi} from 'vitest';

import {MediaDetailOptionsComponent} from './media-detail-options.component';
import {MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef} from "@angular/material/bottom-sheet";
import {MatListModule} from "@angular/material/list";
import {TranslateModule} from "@ngx-translate/core";
import {RenamedMediaOptions} from "../generated/commander/model/renamedMediaOptions";
import {MediaDescriptionData} from "../generated/commander/model/mediaDescriptionData";
import {environment} from "../../environments/environment";

describe('MediaDetailOptionsComponent', () => {
    let component: MediaDetailOptionsComponent;
    let fixture: ComponentFixture<MediaDetailOptionsComponent>;
    let bottomSheetRef: Mocked<MatBottomSheetRef<MediaDetailOptionsComponent>>;

    const first: MediaDescriptionData = {
        posterUrl: '/poster.jpg',
        title: 'First',
        date: '2020',
        description: 'First description',
        cast: ['Actor One', 'Actor Two']
    };
    const second: MediaDescriptionData = {
        title: 'Second',
        description: 'Second description',
        cast: []
    };
    const data: RenamedMediaOptions = {
        origin: 'DISK',
        mediaDescriptions: [first, second]
    };

    beforeEach(async () => {
        bottomSheetRef = {
            dismiss: vi.fn()
        } as unknown as Mocked<MatBottomSheetRef<MediaDetailOptionsComponent>>;

        await TestBed.configureTestingModule({
            declarations: [MediaDetailOptionsComponent],
            providers: [
                {provide: MatBottomSheetRef, useValue: bottomSheetRef},
                {provide: MAT_BOTTOM_SHEET_DATA, useValue: data}
            ],
            imports: [
                MatListModule,
                TranslateModule.forRoot()
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MediaDetailOptionsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should expose the injected data', () => {
        expect(component.data).toBe(data);
        expect(component.fallbackPosterUrl).toBe(environment.fallbackPosterUrl);
    });

    it('should render the origin and all descriptions', () => {
        const text = fixture.nativeElement.textContent;

        expect(text).toContain('origin');
        expect(text).toContain('DISK');
        expect(text).toContain('First');
        expect(text).toContain('(2020)');
        expect(text).toContain('First description');
        expect(text).toContain('Second');
        expect(text).toContain('Second description');
    });

    it('should render the poster urls and the fallback poster', () => {
        const posters: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));

        expect(posters.length).toBe(2);
        expect(posters[0].src).toContain('/poster.jpg');
        expect(posters[1].src).toContain(environment.fallbackPosterUrl);
    });

    it('should render the cast of each description', () => {
        const text = fixture.nativeElement.textContent;

        expect(text).toContain('Actor One');
        expect(text).toContain('Actor Two');
    });

    it('should dismiss the sheet with the selected description', () => {
        component.selectDescription(first);

        expect(bottomSheetRef.dismiss).toHaveBeenCalledWith(first);
    });

    it('should dismiss with the clicked description', () => {
        const firstLink: HTMLAnchorElement = fixture.nativeElement.querySelector('a');

        firstLink.click();

        expect(bottomSheetRef.dismiss).toHaveBeenCalledWith(first);
    });
});
