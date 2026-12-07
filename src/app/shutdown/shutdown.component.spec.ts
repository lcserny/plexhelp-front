import {ComponentFixture, TestBed} from '@angular/core/testing';
import {
    SHUTDOWN_FAILED_KEY, SHUTDOWN_SUCCESS_KEY,
    RESTART_FAILED_KEY, RESTART_SUCCESS_KEY,
    SLEEP_FAILED_KEY, SLEEP_SUCCESS_KEY,
    SERVICE_RESTART_SUCCESS_KEY, SERVICE_RESTART_FAILED_KEY,
    PROVIDE_SERVICE_NAME_KEY,
    ShutdownComponent, DELAY_PING_MS, POLL_INTERVAL_MS, MAX_POLL_ATTEMPTS,
} from './shutdown.component';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient, provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import {MatSnackBarModule, MatSnackBarRef} from "@angular/material/snack-bar";
import {NoopAnimationsModule} from "@angular/platform-browser/animations";
import {MatFormFieldModule} from "@angular/material/form-field";
import {TextFieldModule} from "@angular/cdk/text-field";
import {MatInputModule} from "@angular/material/input";
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {environment} from "../../environments/environment.test";
import {CommandResponse} from "../generated/commander/model/commandResponse";
import {TranslateModule} from "@ngx-translate/core";
import {CLOSE_KEY, DURATION} from "../app.component";
import {LoadingService} from "../loading.service";
import {vi} from "vitest";

describe('ShutdownComponent', () => {
    let component: ShutdownComponent;
    let fixture: ComponentFixture<ShutdownComponent>;
    let httpTestingController: HttpTestingController;

    const commandsUrl = `${environment.commanderApiUrl}/commands`;
    const pingUrl = `${environment.commanderApiUrl}/ping`;

    beforeEach(async () => {
        vi.useFakeTimers();
        
        await TestBed.configureTestingModule({
    declarations: [ShutdownComponent],
    imports: [MatSnackBarModule,
        NoopAnimationsModule,
        MatFormFieldModule,
        TextFieldModule,
        MatInputModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule.forRoot()],
    providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting()]
}).compileComponents();

        TestBed.inject(HttpClient);
        TestBed.inject(LoadingService).setLoading(false);
        httpTestingController = TestBed.inject(HttpTestingController);

        localStorage.clear();
        fixture = TestBed.createComponent(ShutdownComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('shutdown', () => {
        it('should show success popup when server goes down', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.shutdown();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).flush(null, {status: 404, statusText: 'Not Found'});

            expect(component.snackBar.open).toHaveBeenCalledWith(SHUTDOWN_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show failure popup when server stays up', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.shutdown();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            
            // Wait for initial delay before polling starts
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            
            // Server stays up for all polling attempts
            // First ping + (MAX_POLL_ATTEMPTS - 1) more pings = MAX_POLL_ATTEMPTS total
            for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
                httpTestingController.expectOne(pingUrl).flush(null, {status: 200, statusText: 'OK'});
                if (i < MAX_POLL_ATTEMPTS - 1) {
                    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
                }
            }
            
            // Advance time to ensure all timers complete
            await vi.runAllTimersAsync();

            expect(component.snackBar.open).toHaveBeenCalledWith(SHUTDOWN_FAILED_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show success popup on unexpected ping error', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.shutdown();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).error(new ProgressEvent('network error'));

            expect(component.snackBar.open).toHaveBeenCalledWith(SHUTDOWN_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });
    });

    describe('reboot', () => {
        it('should show success popup when server goes down', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.reboot();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).flush(null, {status: 404, statusText: 'Not Found'});

            expect(component.snackBar.open).toHaveBeenCalledWith(RESTART_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show failure popup when server stays up', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.reboot();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            
            // Wait for initial delay before polling starts
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            
            // Server stays up for all polling attempts
            // First ping + (MAX_POLL_ATTEMPTS - 1) more pings = MAX_POLL_ATTEMPTS total
            for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
                httpTestingController.expectOne(pingUrl).flush(null, {status: 200, statusText: 'OK'});
                if (i < MAX_POLL_ATTEMPTS - 1) {
                    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
                }
            }
            
            // Advance time to ensure all timers complete
            await vi.runAllTimersAsync();

            expect(component.snackBar.open).toHaveBeenCalledWith(RESTART_FAILED_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show success popup on unexpected ping error', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.reboot();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).error(new ProgressEvent('network error'));

            expect(component.snackBar.open).toHaveBeenCalledWith(RESTART_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });
    });

    describe('sleep', () => {
        it('should show success popup when server goes down', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.sleep();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).flush(null, {status: 404, statusText: 'Not Found'});

            expect(component.snackBar.open).toHaveBeenCalledWith(SLEEP_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show failure popup when server stays up', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.sleep();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            
            // Wait for initial delay before polling starts
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            
            // Server stays up for all polling attempts
            // First ping + (MAX_POLL_ATTEMPTS - 1) more pings = MAX_POLL_ATTEMPTS total
            for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
                httpTestingController.expectOne(pingUrl).flush(null, {status: 200, statusText: 'OK'});
                if (i < MAX_POLL_ATTEMPTS - 1) {
                    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
                }
            }
            
            // Advance time to ensure all timers complete
            await vi.runAllTimersAsync();

            expect(component.snackBar.open).toHaveBeenCalledWith(SLEEP_FAILED_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show success popup on unexpected ping error', async () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.sleep();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);
            await vi.advanceTimersByTimeAsync(DELAY_PING_MS);
            httpTestingController.expectOne(pingUrl).error(new ProgressEvent('network error'));

            expect(component.snackBar.open).toHaveBeenCalledWith(SLEEP_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });
    });

    describe('restartService', () => {
        it('should show success popup when command succeeds', () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.serviceForm.get('serviceName')?.setValue('nginx');
            component.restartService();

            httpTestingController.expectOne(commandsUrl).flush({status: "SUCCESS"} as CommandResponse);

            expect(component.snackBar.open).toHaveBeenCalledWith(SERVICE_RESTART_SUCCESS_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show failure popup on HTTP error', () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.serviceForm.get('serviceName')?.setValue('nginx');
            component.restartService();

            httpTestingController.expectOne(commandsUrl).error(new ProgressEvent('network error'));

            expect(component.snackBar.open).toHaveBeenCalledWith(SERVICE_RESTART_FAILED_KEY, CLOSE_KEY, {duration: DURATION});
        });

        it('should show prompt popup when service name is empty', () => {
            vi.spyOn(component.snackBar, 'open').mockReturnValue({} as MatSnackBarRef<any>);
            component.restartService();

            expect(component.snackBar.open).toHaveBeenCalledWith(PROVIDE_SERVICE_NAME_KEY, CLOSE_KEY, {duration: DURATION});
        });
    });

    afterEach(() => {
        httpTestingController.verify();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });
});
