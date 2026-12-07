import {Component, ChangeDetectionStrategy} from '@angular/core';
import {ShutdownService} from '../shutdown.service';
import {LoadingService} from '../loading.service';
import {MatSnackBar} from "@angular/material/snack-bar";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {TranslateService} from "@ngx-translate/core";
import {CLOSE_KEY, DURATION} from "../app.component";
import {finalize, switchMap, timer, Observable} from "rxjs";

export const SHUTDOWN_SUCCESS_KEY = "shutdown successful";
export const SHUTDOWN_FAILED_KEY = "shutdown failed";
export const RESTART_SUCCESS_KEY = "restart successful";
export const RESTART_FAILED_KEY = "restart failed";
export const SLEEP_SUCCESS_KEY = "sleep successful";
export const SLEEP_FAILED_KEY = "sleep failed";
export const SERVICE_RESTART_SUCCESS_KEY = "service restart successful";
export const SERVICE_RESTART_FAILED_KEY = "service restart failed";
export const PROVIDE_SERVICE_NAME_KEY = "provide service name";

export const SERVICE_NAME_KEY = "vm-front-serviceName";
export const DELAY_PING_MS = 3000;
export const POLL_INTERVAL_MS = 250;
export const MAX_POLL_ATTEMPTS = 20;

@Component({
    selector: 'app-shutdown',
    templateUrl: './shutdown.component.html',
    styleUrls: ['./shutdown.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ShutdownComponent {

    shutdownForm: FormGroup;
    serviceForm: FormGroup;
    serviceName: string | null;

    constructor(private shutdownService: ShutdownService,
                private loadingService: LoadingService,
                public snackBar: MatSnackBar,
                private translateService: TranslateService) {
        this.serviceName = localStorage.getItem(SERVICE_NAME_KEY);

        this.shutdownForm = new FormGroup({
            minutes: new FormControl(''),
        });

        this.serviceForm = new FormGroup({
            serviceName: new FormControl(this.serviceName, [Validators.required]),
        });
    }

    shutdown(): void {
        const minutes = Number(this.shutdownForm.get("minutes")?.value || 0);
        this.shutdownService.shutdown(minutes).subscribe();
        this.ensureServerStopped(minutes, SHUTDOWN_SUCCESS_KEY, SHUTDOWN_FAILED_KEY);
    }

    reboot(): void {
        const minutes = Number(this.shutdownForm.get("minutes")?.value || 0);
        this.shutdownService.reboot(minutes).subscribe();
        this.ensureServerStopped(minutes, RESTART_SUCCESS_KEY, RESTART_FAILED_KEY);
    }

    sleep(): void {
        const minutes = Number(this.shutdownForm.get("minutes")?.value || 0);
        this.shutdownService.sleep(minutes).subscribe();
        this.ensureServerStopped(minutes, SLEEP_SUCCESS_KEY, SLEEP_FAILED_KEY);
    }

    ensureServerStopped(minutes: number, successKey: string, failureKey: string): void {
        this.loadingService.setPinnedLoading(true);
        const waitMs = minutes * 60 * 1000 + DELAY_PING_MS;
        
        const pollUntilDown = (): Observable<boolean> => {
            let attempt = 0;
            
            return new Observable<boolean>(observer => {
                const poll = () => {
                    if (attempt >= MAX_POLL_ATTEMPTS) {
                        // Server is still up after max attempts - this is a failure
                        observer.next(false);
                        observer.complete();
                        return;
                    }
                    
                    this.shutdownService.ping().subscribe({
                        next: isUp => {
                            if (!isUp) {
                                // Server is down - this is success
                                observer.next(true);
                                observer.complete();
                            } else {
                                // Server is still up, try again
                                attempt++;
                                setTimeout(poll, POLL_INTERVAL_MS);
                            }
                        },
                        error: () => {
                            // Error during ping - assume server is down (success)
                            observer.next(true);
                            observer.complete();
                        }
                    });
                };
                
                poll();
            });
        };

        timer(waitMs).pipe(
            switchMap(() => pollUntilDown()),
            finalize(() => this.loadingService.setPinnedLoading(false))
        ).subscribe({
            next: isDown => {
                if (isDown) {
                    this.showPopup(this.translateService.instant(successKey));
                } else {
                    this.showPopup(this.translateService.instant(failureKey));
                }
            },
            error: () => this.showPopup(this.translateService.instant(failureKey))
        });
    }

    restartService(): void {
        if (!this.serviceForm.valid) {
            this.showPopup(this.translateService.instant(PROVIDE_SERVICE_NAME_KEY));
            return
        }

        const serviceName: string = this.serviceForm.get("serviceName")?.value;
        localStorage.setItem(SERVICE_NAME_KEY, serviceName);

        const minutes = this.shutdownForm.get("minutes")?.value || 0;
        this.shutdownService.restartService(Number(minutes), serviceName).subscribe({
            next: _ => this.showPopup(this.translateService.instant(SERVICE_RESTART_SUCCESS_KEY)),
            error: _ => this.showPopup(this.translateService.instant(SERVICE_RESTART_FAILED_KEY))
        });
    }

    private showPopup(message: string) {
        this.snackBar.open(message, this.translateService.instant(CLOSE_KEY), {duration: DURATION});
    }
}
