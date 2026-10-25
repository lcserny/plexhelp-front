import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpTestingController, provideHttpClientTesting} from "@angular/common/http/testing";
import {DatePipe} from "@angular/common";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {MatSnackBar, MatSnackBarModule} from "@angular/material/snack-bar";
import {MatDialog, MatDialogModule} from "@angular/material/dialog";
import {MatIconModule} from "@angular/material/icon";
import {MatFormFieldModule} from "@angular/material/form-field";
import {MatPaginatorModule} from "@angular/material/paginator";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {MatTableModule} from "@angular/material/table";
import {MatInputModule} from "@angular/material/input";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";
import {provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';
import {of} from "rxjs";
import {Mocked, vi} from "vitest";

import {MagnetsListComponent} from './magnets-list.component';
import {environment} from "../../../environments/environment";
import {PaginatedMagnets} from "../../generated/commander/model/paginatedMagnets";

const MAGNETS_PER_PAGE_KEY = "vm-front-magnets-perPage";

describe('MagnetsListComponent', () => {
    let component: MagnetsListComponent;
    let fixture: ComponentFixture<MagnetsListComponent>;
    let httpMock: HttpTestingController;
    let snackBar: Mocked<MatSnackBar>;
    let dialog: Mocked<MatDialog>;

    const apiUrl = environment.commanderApiUrl;

    const page: PaginatedMagnets = {
        content: [
            {name: 'First', hash: 'hash1', url: 'magnet:1', dateAdded: '1700000000', downloaded: true, dateDownloaded: '1700000100'},
            {name: 'Second', hash: 'hash2', url: 'magnet:2', dateAdded: '1700000200', downloaded: false}
        ],
        page: {size: 10, number: 0, totalElements: 2, totalPages: 1}
    };

    const emptyPage: PaginatedMagnets = {
        content: [],
        page: {size: 10, number: 0, totalElements: 0, totalPages: 0}
    };

    beforeEach(async () => {
        localStorage.removeItem(MAGNETS_PER_PAGE_KEY);
        snackBar = {
            open: vi.fn()
        } as unknown as Mocked<MatSnackBar>;
        dialog = {
            open: vi.fn()
        } as unknown as Mocked<MatDialog>;

        await TestBed.configureTestingModule({
            declarations: [MagnetsListComponent],
            imports: [TranslateModule.forRoot(),
                MatSnackBarModule,
                MatDialogModule,
                MatIconModule,
                MatFormFieldModule,
                MatPaginatorModule,
                ReactiveFormsModule,
                FormsModule,
                MatTableModule,
                MatInputModule,
                NoopAnimationsModule],
            providers: [
                DatePipe,
                {provide: MatSnackBar, useValue: snackBar},
                {provide: MatDialog, useValue: dialog},
                provideHttpClient(withXhr(), withInterceptorsFromDi()),
                provideHttpClientTesting()
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(MagnetsListComponent);
        component = fixture.componentInstance;
        httpMock = TestBed.inject(HttpTestingController);
        fixture.detectChanges();

        flushInitialRequest();
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.removeItem(MAGNETS_PER_PAGE_KEY);
        vi.restoreAllMocks();
    });

    function flushInitialRequest(response: PaginatedMagnets = emptyPage): void {
        httpMock.expectOne(r => r.method === 'GET' && r.url.includes('/magnets'))
            .flush(response);
    }

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize default values', () => {
        expect(component.defaultSort).toEqual(["downloaded,ASC", "dateAdded,ASC"]);
        expect(component.pageSizeOptions).toEqual(environment.pageSizeOptions.magnets);
        expect(component.defaultPageSize).toBe(environment.pageSizeOptions.magnets[0]);
        expect(component.displayedColumns).toEqual(["downloaded", "name", "hash", "dateAdded", "dateDownloaded"]);
        expect(component.totalItems).toBe(0);
        expect(component.noDateText).toBeTruthy();
    });

    it('should load the first page on reset', () => {
        component.reset();

        const req = httpMock.expectOne(r =>
            r.method === 'GET' &&
            r.url.includes('/magnets?page=0&size=10&sort=downloaded,ASC,&sort=dateAdded,ASC')
        );
        req.flush(page);

        expect(component.dataSource.data).toEqual(page.content);
        expect(component.totalItems).toBe(2);
    });

    it('should load magnets with the name filter when the form is valid', () => {
        component.searchForm.setValue({name: 'ubuntu'});

        component.loadMagnets(0, 10, ['name,ASC']);

        const req = httpMock.expectOne(r =>
            r.url.includes('/magnets?page=0&size=10&sort=name,ASC&name=ubuntu')
        );
        req.flush(page);

        expect(component.dataSource.data.length).toBe(2);
    });

    it('should not send the name filter when the form is invalid', () => {
        component.searchForm.setValue({name: '!!!'});

        component.loadMagnets(0, 10, ['name,ASC']);

        const req = httpMock.expectOne(r => r.url.includes('/magnets?page=0&size=10&sort=name,ASC'));
        expect(req.request.url).not.toContain('&name=');
        req.flush(emptyPage);
    });

    it('should show an error when loading magnets fails', () => {
        component.loadMagnets(0, 10, ['name,ASC']);

        httpMock.expectOne(r => r.url.includes('/magnets')).flush(
            {error: {code: 500, type: 'ERROR', message: 'failed'}},
            {status: 500, statusText: 'Server Error'}
        );

        expect(snackBar.open).toHaveBeenCalled();
    });

    it('should store the page size and load the selected page', () => {
        component.onPageChange({pageIndex: 2, pageSize: 20, length: 100, previousPageIndex: 0});

        expect(localStorage.getItem(MAGNETS_PER_PAGE_KEY)).toBe('20');

        const req = httpMock.expectOne(r => r.url.includes('/magnets?page=2&size=20'));
        req.flush(emptyPage);
    });

    it('should use the stored page size as default', () => {
        localStorage.setItem(MAGNETS_PER_PAGE_KEY, '50');
        const recreated = TestBed.createComponent(MagnetsListComponent).componentInstance;
        httpMock.expectOne(r => r.method === 'GET' && r.url.includes('/magnets?page=0&size=50'))
            .flush(emptyPage);

        expect(recreated.defaultPageSize).toBe(50);
    });

    it('should format dates and fall back to the no date text', () => {
        expect(component.formatDate()).toBe(component.noDateText);

        const formatted = component.formatDate('0');
        expect(formatted).not.toBe(component.noDateText);
        expect(formatted).toContain('.');
        expect(formatted).toContain(':');
    });

    it('should add a magnet from the dialog and reload the list', () => {
        dialog.open.mockReturnValue({
            afterClosed: () => of('magnet:?xt=abc')
        } as any);

        component.openAddDialog();

        expect(dialog.open).toHaveBeenCalled();
        const addReq = httpMock.expectOne(`${apiUrl}/magnets`);
        expect(addReq.request.method).toBe('POST');
        expect(addReq.request.body).toBe('magnet:?xt=abc');
        addReq.flush({name: 'New', hash: 'hash', url: 'magnet:?xt=abc', dateAdded: '0'});

        httpMock.expectOne(r => r.method === 'GET' && r.url.includes('/magnets')).flush(emptyPage);
    });

    it('should not add a magnet when the dialog is dismissed without a result', () => {
        dialog.open.mockReturnValue({
            afterClosed: () => of(undefined)
        } as any);

        component.openAddDialog();

        httpMock.expectNone(`${apiUrl}/magnets`);

        expect(dialog.open).toHaveBeenCalled();
    });

    it('should show an error when adding a magnet fails', () => {
        dialog.open.mockReturnValue({
            afterClosed: () => of('magnet:?xt=abc')
        } as any);

        component.openAddDialog();

        httpMock.expectOne(`${apiUrl}/magnets`).flush(
            {error: {code: 500, type: 'ERROR', message: 'failed'}},
            {status: 500, statusText: 'Server Error'}
        );

        expect(snackBar.open).toHaveBeenCalled();
    });

    it('should show an error when searching with an invalid form', () => {
        component.searchForm.setValue({name: '!!!'});

        component.search();

        expect(snackBar.open).toHaveBeenCalled();
        httpMock.expectNone(r => r.method === 'GET' && r.url.includes('/magnets'));
    });

    it('should search when the form is valid', () => {
        component.searchForm.setValue({name: 'ubuntu'});

        component.search();

        const req = httpMock.expectOne(r => r.url.includes('/magnets?page=0&size=10'));
        req.flush(emptyPage);
    });
});
