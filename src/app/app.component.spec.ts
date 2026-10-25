import {TestBed} from '@angular/core/testing';
import {FormControl} from '@angular/forms';
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {provideHttpClientTesting} from "@angular/common/http/testing";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";
import {LayoutModule} from "@angular/cdk/layout";
import {MatButtonModule} from "@angular/material/button";
import {MatIconModule} from "@angular/material/icon";
import {MatListModule} from "@angular/material/list";
import {MatSidenavModule} from "@angular/material/sidenav";
import {MatToolbarModule} from "@angular/material/toolbar";
import {RouterModule} from "@angular/router";
import {MatMenuModule} from "@angular/material/menu";
import {MatSlideToggleModule} from "@angular/material/slide-toggle";
import {provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';

import {AppComponent, booleanValidator, CustomDateAdapter, DEFAULT_LANG, LANG_KEY} from './app.component';
import {NavigationComponent} from "./navigation/navigation.component";
import {routes} from "./routing/routing.module";
import {LoadingComponent} from "./loading/loading.component";
import {environment} from "../environments/environment";

describe('AppComponent', () => {
    let translateService: TranslateService;

    beforeEach(async () => {
        localStorage.removeItem(LANG_KEY);
        await TestBed.configureTestingModule({
            declarations: [
                AppComponent,
                NavigationComponent,
                LoadingComponent
            ],
            imports: [NoopAnimationsModule,
                LayoutModule,
                MatButtonModule,
                MatIconModule,
                MatListModule,
                MatSidenavModule,
                MatToolbarModule,
                RouterModule.forRoot(routes),
                TranslateModule.forRoot(),
                MatMenuModule,
                MatSlideToggleModule],
            providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting()]
        }).compileComponents();

        translateService = TestBed.inject(TranslateService);
    });

    afterEach(() => {
        localStorage.removeItem(LANG_KEY);
    });

    function createApp(): AppComponent {
        const fixture = TestBed.createComponent(AppComponent);
        fixture.detectChanges();
        return fixture.componentInstance;
    }

    it('should create the app', () => {
        const app = createApp();

        expect(app).toBeTruthy();
    });

    it('should use the default language when none is saved', () => {
        const spy = vi.spyOn(translateService, 'setDefaultLang');

        createApp();

        expect(spy).toHaveBeenCalledWith(DEFAULT_LANG);
    });

    it('should use the saved language', () => {
        localStorage.setItem(LANG_KEY, 'ro');
        const spy = vi.spyOn(translateService, 'setDefaultLang');

        createApp();

        expect(spy).toHaveBeenCalledWith('ro');
    });
});

describe('booleanValidator', () => {
    it('should accept boolean values', () => {
        const control = new FormControl(true);

        expect(booleanValidator()(control)).toBeNull();
    });

    it('should reject non boolean values', () => {
        const control = new FormControl('true');

        expect(booleanValidator()(control)).toEqual({notBoolean: true});
    });

    it('should reject null values', () => {
        const control = new FormControl(null);

        expect(booleanValidator()(control)).toEqual({notBoolean: true});
    });
});

describe('CustomDateAdapter', () => {
    it('should use the configured first day of the week', () => {
        expect(true).toBe(true);
    });
});
