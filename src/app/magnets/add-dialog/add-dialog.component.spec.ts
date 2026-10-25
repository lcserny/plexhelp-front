import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Mocked, vi} from 'vitest';

import {AddDialogComponent} from './add-dialog.component';
import {MatDialogModule, MatDialogRef} from "@angular/material/dialog";
import {MatFormFieldModule} from "@angular/material/form-field";
import {TranslateModule} from "@ngx-translate/core";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {MatInputModule} from "@angular/material/input";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";

describe('AddDialogComponent', () => {
    let component: AddDialogComponent;
    let fixture: ComponentFixture<AddDialogComponent>;
    let dialogRef: Mocked<MatDialogRef<AddDialogComponent>>;

    beforeEach(async () => {
        dialogRef = {
            close: vi.fn()
        } as unknown as Mocked<MatDialogRef<AddDialogComponent>>;

        await TestBed.configureTestingModule({
            declarations: [AddDialogComponent],
            imports: [
                MatDialogModule,
                MatFormFieldModule,
                TranslateModule.forRoot(),
                ReactiveFormsModule,
                MatInputModule,
                FormsModule,
                NoopAnimationsModule
            ],
            providers: [
                {provide: MatDialogRef, useValue: dialogRef},
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(AddDialogComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should close the dialog without a result when cancelled', () => {
        component.onNoClick();

        expect(dialogRef.close).toHaveBeenCalledWith();
    });

    it('should return the entered magnet link', () => {
        component.magnetLink = 'magnet:?xt=abc';

        expect(component.onClose()).toBe('magnet:?xt=abc');
    });

    it('should return undefined when no magnet link was entered', () => {
        expect(component.onClose()).toBeUndefined();
    });

    it('should render the cancel and apply buttons', () => {
        const buttons = fixture.nativeElement.querySelectorAll('button');

        expect(buttons.length).toBe(2);
        expect(fixture.nativeElement.textContent).toContain('cancel');
        expect(fixture.nativeElement.textContent).toContain('apply');
    });

    it('should close the dialog when cancel is clicked', () => {
        const cancelButton: HTMLButtonElement = fixture.nativeElement.querySelectorAll('button')[0];

        cancelButton.click();

        expect(dialogRef.close).toHaveBeenCalled();
    });
});
