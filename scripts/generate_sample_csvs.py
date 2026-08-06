#!/usr/bin/env python3
import os
import numpy as np

def generate_sample(word, filename, beta_freq, beta_amp, burst_mult, noise_amp):
    fs = 256
    duration = 3.0
    N = int(fs * duration)
    t = np.linspace(0, duration, N, endpoint=False)
    
    env = np.exp(-((t - 1.5) / 0.55)**2) * burst_mult
    alpha_bg = 0.12 * np.sin(2 * np.pi * 10.0 * t)
    beta_wave = np.sin(2 * np.pi * beta_freq * t)
    noise = np.random.normal(0, noise_amp, N) + 0.02 * np.sin(2 * np.pi * 50.0 * t)
    
    voltage = alpha_bg + (beta_amp * env * beta_wave) + noise
    
    os.makedirs("public", exist_ok=True)
    with open(f"public/{filename}", "w") as f:
        f.write("time,voltage\n")
        for ti, vi in zip(t, voltage):
            f.write(f"{ti:.4f},{vi:.5f}\n")
    print(f"Generated public/{filename} ({N} samples)")

if __name__ == "__main__":
    generate_sample("HELLO", "sample_hello.csv", 18.0, 0.35, 1.1, 0.04)
    generate_sample("HELP ME", "sample_help_me.csv", 23.5, 0.48, 1.7, 0.08)
    generate_sample("YES", "sample_yes.csv", 15.2, 0.22, 0.9, 0.03)
    generate_sample("STOP", "sample_stop.csv", 27.0, 0.55, 2.1, 0.07)
    generate_sample("THANK YOU", "sample_thank_you.csv", 20.5, 0.38, 1.3, 0.05)
