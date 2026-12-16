# ∿ Signals & Systems — Visual Lab

An interactive, browser-based companion for an undergraduate **Signals & Systems** course.
Every concept is taught with live graphs: drag sliders, move poles and zeros, and watch
convolutions, Fourier series and aliasing happen in real time.

**▶ Live site:** https://fatima-tu-zahrah.github.io/signals-and-systems-visual-lab/

Created by **Fatima tu Zahrah**, Satellite Communication Systems Intern at **SUPARCO** (Space & Upper Atmosphere Research Commission), Lahore.

No installation, no build step — plain HTML, CSS and JavaScript (KaTeX is bundled for the equations).

## Topics (27)

| Section | Topics |
|---|---|
| **Foundations: Signals** | CT / DT / digital signals · Elementary signals (step, impulse, ramp, exp, sinusoid, rect, tri, sinc) & the sifting property · Time shifting, scaling & reversal · Even/odd decomposition · Energy & power signals · Periodicity (CT & DT) · Complex exponentials, phasors & the s-plane |
| **Systems** | Live tester for memory, causality, linearity, time-invariance, BIBO stability and invertibility |
| **LTI Systems & Convolution** | Impulse response & superposition · Discrete convolution (flip & slide) · Continuous convolution (animated overlap area) · Difference equations & recursive (IIR) systems · Cross-correlation & radar delay estimation |
| **Fourier Analysis** | Fourier series (harmonic synthesis, line spectra, Gibbs, Parseval, epicycles) · Fourier transform & time-bandwidth duality · Fourier transform properties |
| **Sampling & DT Fourier** | Sampling theorem & aliasing (incl. wagon-wheel effect) · Sinc / ZOH / linear reconstruction · DTFT vs DFT, leakage, windows, resolution · Spectrogram (STFT) |
| **Laplace & z-Transforms** | s-plane pole–zero explorer with |H(s)| heat-map, ROC, frequency & impulse response · First- and second-order systems (damping, overshoot, settling, Bode) · z-plane explorer with unit circle, stability & geometric frequency response |
| **Filters & Applications** | Frequency response & Bode plots · Ideal vs Butterworth filters on a noisy signal · FIR filters (moving average, differencer, echo/comb) · Amplitude modulation & demodulation |

Each topic has a short explanation, key equations, one or more interactive labs, and a quick self-check quiz.

## Run locally

```bash
git clone https://github.com/fatima-tu-zahrah/signals-and-systems-visual-lab.git
cd signals-and-systems-visual-lab
python3 -m http.server 8000   # then open http://localhost:8000
```

(Opening `index.html` directly also works.)

## Project structure

```
index.html            page shell
css/style.css         theme & layout
js/dsp.js             DSP helpers: FFT, DFT, DTFT, convolution, filters, ODE simulation
js/plot.js            tiny canvas plotting library
js/ui.js              sliders, quizzes, animation & topic registry
js/app.js             router, sidebar, home page
js/topics/*.js        one file per course section
vendor/katex/         KaTeX for math rendering
```

To add a topic, call `Topics.add({ id, group, title, blurb, render(main) { ... } })` in one of the topic files.
