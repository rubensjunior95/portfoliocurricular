import { AfterViewInit, Component, ElementRef, HostListener, Input, OnDestroy, PLATFORM_ID, ViewChild, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LOCALE_LABELS, LOCALE_NATIVE, PortfolioService } from '../core/portfolio.service';
import { DownloadCvMenuComponent } from './download-cv-menu.component';

const HOME_SECTIONS = ['sobre', 'kodeskill', 'experiencia', 'impacto', 'formacao', 'contato'] as const;
type HomeSection = (typeof HOME_SECTIONS)[number];

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, DownloadCvMenuComponent],
  template: `
    @let c = portfolio.content();
    <header class="site-header no-print">
      <div class="page-container header-inner">
        <a [routerLink]="portfolio.homePath()" class="brand">
          <img src="/brand/kodeskill-k.png" alt="" width="28" height="22" class="brand-mark" />
          <span>{{ c.profile.shortName }}</span>
        </a>

        <nav #nav id="site-nav" class="header-nav" [class.open]="menuOpen()" [attr.aria-label]="c.nav.main">
          @if (mode === 'home') {
            <a [routerLink]="portfolio.homePath()" fragment="sobre" [class.active]="activeSection() === 'sobre'" [attr.aria-current]="activeSection() === 'sobre' ? 'location' : null" (click)="close()">{{ c.nav.about }}</a>
            <a [routerLink]="portfolio.homePath()" fragment="kodeskill" [class.active]="activeSection() === 'kodeskill'" [attr.aria-current]="activeSection() === 'kodeskill' ? 'location' : null" (click)="close()">{{ c.nav.company }}</a>
            <a [routerLink]="portfolio.homePath()" fragment="experiencia" [class.active]="activeSection() === 'experiencia'" [attr.aria-current]="activeSection() === 'experiencia' ? 'location' : null" (click)="close()">{{ c.nav.experience }}</a>
            <a [routerLink]="portfolio.homePath()" fragment="impacto" [class.active]="activeSection() === 'impacto'" [attr.aria-current]="activeSection() === 'impacto' ? 'location' : null" (click)="close()">{{ c.nav.impact }}</a>
            <a [routerLink]="portfolio.homePath()" fragment="formacao" [class.active]="activeSection() === 'formacao'" [attr.aria-current]="activeSection() === 'formacao' ? 'location' : null" (click)="close()">{{ c.nav.education }}</a>
            <a [routerLink]="portfolio.servicesPath()" (click)="close()">{{ c.nav.services }}</a>
            <a [routerLink]="portfolio.homePath()" fragment="contato" [class.active]="activeSection() === 'contato'" [attr.aria-current]="activeSection() === 'contato' ? 'location' : null" (click)="close()">{{ c.nav.contact }}</a>
          } @else {
            <a [routerLink]="portfolio.homePath()" (click)="close()">{{ c.servicesPage.back }}</a>
          }
          <div class="header-nav-cv">
            <app-download-cv-menu variant="stack" (picked)="close()" />
          </div>
        </nav>

        <div class="header-actions">
          <nav class="locale-switcher" [attr.aria-label]="c.nav.language">
            @for (l of portfolio.locales; track l) {
              <a
                [routerLink]="portfolio.pathFor(l)"
                [class.active]="portfolio.locale() === l"
                [attr.aria-current]="portfolio.locale() === l ? 'page' : null"
                [attr.hreflang]="l"
                [attr.lang]="l"
              ><span aria-hidden="true">{{ labels[l] }}</span><span class="sr-only">{{ native[l] }}</span></a>
            }
          </nav>
          <div class="hide-mobile">
            <app-download-cv-menu variant="compact" />
          </div>
          <a [routerLink]="portfolio.homePath()" fragment="contato" class="btn btn-primary btn-sm hide-mobile">
            {{ c.nav.talk }}
          </a>
          <button
            #toggle
            type="button"
            class="menu-toggle"
            aria-controls="site-nav"
            [attr.aria-label]="c.nav.openMenu"
            [attr.aria-expanded]="menuOpen()"
            (click)="toggleMenu()"
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  @Input() mode: 'home' | 'services' = 'home';
  @ViewChild('nav') private nav?: ElementRef<HTMLElement>;
  @ViewChild('toggle') private toggle?: ElementRef<HTMLButtonElement>;

  readonly portfolio = inject(PortfolioService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly labels = LOCALE_LABELS;
  readonly native = LOCALE_NATIVE;
  readonly menuOpen = signal(false);
  readonly activeSection = signal<HomeSection | ''>('');
  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (!this.isBrowser || this.mode !== 'home') return;
    const sections = HOME_SECTIONS
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const id = visible?.target.id;
        if (id && (HOME_SECTIONS as readonly string[]).includes(id)) {
          this.activeSection.set(id as HomeSection);
        }
      },
      { rootMargin: '-28% 0px -55% 0px', threshold: [0.15, 0.35, 0.6] },
    );
    for (const section of sections) this.observer.observe(section);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    if (this.menuOpen()) {
      setTimeout(() => this.nav?.nativeElement.querySelector<HTMLElement>('a, button')?.focus());
    }
  }

  close(): void {
    this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    if (!this.menuOpen()) return;
    this.close();
    this.toggle?.nativeElement.focus();
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }
}
