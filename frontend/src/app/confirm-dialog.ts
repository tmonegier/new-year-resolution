import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatButton, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Delete “{{ title }}”?</h2>
    <mat-dialog-content
      >Its targets and everything you logged will be gone for good.</mat-dialog-content
    >
    <mat-dialog-actions align="end">
      <button matButton [mat-dialog-close]="false">Keep it</button>
      <button matButton="filled" [mat-dialog-close]="true">Delete</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmDialog {
  protected readonly title = inject<string>(MAT_DIALOG_DATA);
}
