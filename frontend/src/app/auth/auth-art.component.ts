import { Component } from '@angular/core';

// Animated original illustration: drifting clouds, pulsing sun, swaying laundry, rising bubbles.
@Component({
  selector: 'app-auth-art',
  standalone: true,
  template: `
    <div class="art">
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#3b9ae8"/><stop offset=".6" stop-color="#8fd0f5"/><stop offset="1" stop-color="#dff4fb"/>
          </linearGradient>
          <radialGradient id="sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#fbe58d"/><stop offset="1" stop-color="#fbe58d" stop-opacity="0"/></radialGradient>
          <g id="shirt"><path d="M0 0 L-24 9 L-38 34 L-25 42 L-18 33 L-18 78 L18 78 L18 33 L25 42 L38 34 L24 9 Z"/></g>
        </defs>
        <rect width="600" height="800" fill="url(#sky)"/>
        <g class="sun"><circle cx="120" cy="190" r="150" fill="url(#sun)"/><circle cx="120" cy="190" r="52" fill="#fdf0a8"/></g>
        <g class="cloud c1"><ellipse cx="430" cy="150" rx="90" ry="16" fill="#fff" opacity=".6"/></g>
        <g class="cloud c2"><ellipse cx="500" cy="196" rx="60" ry="11" fill="#fff" opacity=".45"/></g>
        <path d="M0 430 L120 330 L230 420 L340 300 L470 410 L600 340 V800 H0Z" fill="#6bbfe6"/>
        <path d="M0 520 Q150 430 300 520 T600 480 V800 H0Z" fill="#2c97cf"/>
        <path d="M0 610 Q200 520 380 600 T600 570 V800 H0Z" fill="#1d6fa8"/>
        <path d="M0 700 Q220 620 420 690 T600 670 V800 H0Z" fill="#173a66"/>
        <g stroke="#0f2a4d" stroke-width="5" stroke-linecap="round">
          <line x1="90" y1="520" x2="90" y2="690"/><line x1="510" y1="500" x2="510" y2="680"/>
        </g>
        <path d="M90 530 Q300 610 510 510" fill="none" stroke="#0f2a4d" stroke-width="2.5"/>
        <g stroke="#0f2a4d" stroke-width="1.5">
          <g class="sway" style="--d:0s"><use href="#shirt" x="170" y="560" fill="#ffffff"/></g>
          <g class="sway" style="--d:-.9s"><use href="#shirt" x="260" y="580" fill="#cfe9f7"/></g>
          <g class="sway" style="--d:-1.8s"><use href="#shirt" x="350" y="578" fill="#f6b64a"/></g>
          <g class="sway" style="--d:-2.7s"><use href="#shirt" x="435" y="555" fill="#ffffff"/></g>
        </g>
        <g fill="none" stroke="#fff" stroke-width="2" opacity=".7">
          <circle class="bubble" style="--x:70px;--d:0s" cx="140" cy="780" r="10"/>
          <circle class="bubble" style="--x:-40px;--d:2.2s" cx="300" cy="780" r="14"/>
          <circle class="bubble" style="--x:50px;--d:4.1s" cx="420" cy="780" r="8"/>
          <circle class="bubble" style="--x:-60px;--d:1.3s" cx="520" cy="780" r="12"/>
          <circle class="bubble" style="--x:30px;--d:5.2s" cx="220" cy="780" r="6"/>
        </g>
      </svg>
      <div class="art-copy">
        <span>Laundry Management System</span>
        <h2>Every order, spotless.</h2>
      </div>
    </div>
  `,
})
export class AuthArtComponent {}
