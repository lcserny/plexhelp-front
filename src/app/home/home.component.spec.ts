import {ComponentFixture, TestBed} from '@angular/core/testing';

import {HomeComponent} from './home.component';
import {TranslateModule} from "@ngx-translate/core";

describe('HomeComponent', () => {
    let component: HomeComponent;
    let fixture: ComponentFixture<HomeComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            declarations: [ HomeComponent ],
            imports: [
                TranslateModule.forRoot()
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(HomeComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should render the welcome title', () => {
        const heading: HTMLElement = fixture.nativeElement.querySelector('h1');

        expect(heading).toBeTruthy();
        expect(heading.textContent).toContain('welcome');
    });

    it('should render the navigation hint', () => {
        const subtitle: HTMLElement = fixture.nativeElement.querySelector('h3');

        expect(subtitle).toBeTruthy();
        expect(subtitle.textContent).toContain('use links menu to action');
    });
});
