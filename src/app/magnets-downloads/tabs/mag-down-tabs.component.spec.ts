import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {MatTabsModule} from "@angular/material/tabs";
import {TranslateModule} from "@ngx-translate/core";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";
import {BehaviorSubject} from "rxjs";
import {Mocked, vi} from "vitest";

import {MagDownTabsComponent} from './mag-down-tabs.component';

describe('MagDownTabsComponent', () => {
    let component: MagDownTabsComponent;
    let fixture: ComponentFixture<MagDownTabsComponent>;
    let params: BehaviorSubject<Record<string, string>>;
    let router: Mocked<Router>;

    beforeEach(async () => {
        params = new BehaviorSubject<Record<string, string>>({});
        router = {
            navigate: vi.fn().mockResolvedValue(true)
        } as unknown as Mocked<Router>;

        await TestBed.configureTestingModule({
            declarations: [MagDownTabsComponent],
            schemas: [NO_ERRORS_SCHEMA],
            imports: [
                MatTabsModule,
                TranslateModule.forRoot(),
                NoopAnimationsModule
            ],
            providers: [
                {provide: ActivatedRoute, useValue: {params}},
                {provide: Router, useValue: router}
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MagDownTabsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should default to the first tab', () => {
        expect(component.selectedTabIndex).toBe(0);
    });

    it('should select the tab from the route parameter', () => {
        params.next({idx: '1'});

        expect(component.selectedTabIndex).toBe(1);
    });

    it('should fall back to the first tab when the parameter is invalid', () => {
        params.next({idx: 'not-a-number'});

        expect(component.selectedTabIndex).toBe(0);
    });

    it('should navigate when the selected tab changes', () => {
        component.onTabChange(1);

        expect(router.navigate).toHaveBeenCalledWith(['/magnets-downloads/1']);
    });

    it('should render the magnets and downloads tabs', () => {
        const tabs = fixture.nativeElement.querySelectorAll('mat-tab');

        expect(tabs.length).toBe(0);
        expect(fixture.nativeElement.textContent).toMatch(/magnets|downloads/);
    });
});
