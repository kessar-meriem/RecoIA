import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { ToastService } from './core/toast.service';

describe('AppComponent', () => {
  it('affiche un toast quand le service en publie un', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(AppComponent);
    TestBed.inject(ToastService).error('Oups');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.toast')?.textContent).toContain('Oups');
  });
});
