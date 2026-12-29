import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortfolioService } from '../../core/portfolio.service';
import { DownloadCvMenuComponent } from '../../shared/download-cv-menu.component';
import { FooterComponent } from '../../shared/footer.component';
import { HeaderComponent } from '../../shared/header.component';
import { IconComponent } from '../../shared/icon.component';

const STACK_PREVIEW = 12;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, HeaderComponent, FooterComponent, DownloadCvMenuComponent, IconComponent],
  templateUrl: './home.component.html',
  host: { class: 'site-page' },
})
export class HomeComponent {
  readonly portfolio = inject(PortfolioService);
  readonly copied = signal(false);
  readonly stackPreview = STACK_PREVIEW;
  private copyTimer?: ReturnType<typeof setTimeout>;

  /** Separa "LevFlow: texto" em rótulo e corpo para destacar o rótulo. */
  label(paragraph: string): { label: string; body: string } | null {
    const match = /^([^:]{3,80}):\s+(.*)$/s.exec(paragraph);
    return match ? { label: match[1], body: match[2] } : null;
  }

  previewStack(stack: string[] | undefined): string[] {
    return (stack ?? []).slice(0, STACK_PREVIEW);
  }

  extraStack(stack: string[] | undefined): string[] {
    return (stack ?? []).slice(STACK_PREVIEW);
  }

  sentence(text: string): string {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  async copyEmail(email: string): Promise<void> {
    const copied = await this.writeClipboard(email);
    if (!copied) return;
    this.copied.set(true);
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => this.copied.set(false), 2200);
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      return copied;
    }
  }

  onPhotoPointer(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--tilt-x', `${(-py * 6).toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${(px * 8).toFixed(2)}deg`);
  }

  onPhotoLeave(event: PointerEvent): void {
    const el = event.currentTarget as HTMLElement;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  }
}
