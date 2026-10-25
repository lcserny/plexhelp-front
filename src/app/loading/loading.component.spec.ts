import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Mocked, vi } from 'vitest';

import { LoadingComponent } from './loading.component';
import { LoadingService } from '../loading.service';

describe('LoadingComponent', () => {
  let component: LoadingComponent;
  let fixture: ComponentFixture<LoadingComponent>;
  let loadingService: Mocked<LoadingService>;

  beforeEach(async () => {
    loadingService = {
      getLoading: vi.fn().mockReturnValue(false),
      setLoading: vi.fn(),
      setPinnedLoading: vi.fn()
    } as unknown as Mocked<LoadingService>;

    await TestBed.configureTestingModule({
      declarations: [ LoadingComponent ],
      providers: [{ provide: LoadingService, useValue: loadingService }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoadingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose the loading service', () => {
    expect(component.loadingService).toBe(loadingService);
  });

  it('should not render the loader when not loading', () => {
    expect(fixture.nativeElement.querySelector('#loading-container')).toBeNull();
  });

  it('should render the loader when loading', () => {
    loadingService.getLoading.mockReturnValue(true);
    fixture = TestBed.createComponent(LoadingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#loading-container')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.loading span').length).toBe(4);
  });
});
