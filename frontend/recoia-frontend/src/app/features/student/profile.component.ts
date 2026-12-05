import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { BookApi, StudentApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { ToastService } from '../../core/toast.service';
import { CategoryChipsComponent } from '../../shared/category-chips.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CategoryChipsComponent],
  template: `
    <h1>Mon profil</h1>
    <form class="card" [formGroup]="form" (ngSubmit)="save()" style="max-width:640px">
      <label>Nom complet<input formControlName="fullName" maxlength="120" /></label>
      @if (form.controls.fullName.touched && form.controls.fullName.invalid) { <small class="error">Le nom est obligatoire.</small> }
      <label>Université<input formControlName="university" maxlength="190" /></label>
      <label>Filière<input formControlName="fieldOfStudy" maxlength="190" /></label>
      <label>Niveau<select formControlName="level"><option value="">—</option>
        @for (l of levels; track l) { <option>{{ l }}</option> }</select></label>
      <div><strong>Centres d’intérêt</strong> <small class="muted">({{ interests().length }}/30)</small>
        <app-category-chips [items]="genres()" [selected]="interests()" (toggled)="toggle($event)" /></div>
      <button class="btn" [disabled]="form.invalid || busy()">{{ busy() ? 'Enregistrement…' : 'Enregistrer' }}</button>
    </form>`,
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private api = inject(StudentApi);
  private toast = inject(ToastService);
  levels = ['L1', 'L2', 'L3', 'M1', 'M2', 'Doctorat'];
  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]], university: [''], fieldOfStudy: [''], level: [''],
  });
  genres = signal<string[]>([]);
  interests = signal<string[]>([]);
  busy = signal(false);

  constructor() {
    inject(BookApi).genres().subscribe(g => this.genres.set(g));
    this.api.me().pipe(catchError(() => of(null))).subscribe(p => {
      if (!p) return;
      this.form.patchValue({ fullName: p.fullName, university: p.university ?? '', fieldOfStudy: p.fieldOfStudy ?? '', level: p.level ?? '' });
      this.interests.set([...p.interests]);
    });
  }
  toggle(g: string) {
    this.interests.update(list => list.includes(g) ? list.filter(x => x !== g) : list.length < 30 ? [...list, g] : list);
  }
  save() {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.api.save({ ...this.form.getRawValue(), interests: this.interests() }).subscribe({
      next: () => { this.busy.set(false); this.toast.ok('Profil enregistré.'); },
      error: e => { this.busy.set(false); this.toast.error(errorMessage(e)); },
    });
  }
}
