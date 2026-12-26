# Physical layer

## Physical layer responsibilities

The **physical layer** moves raw bits across a medium as electrical, optical, or radio signals, defining bit representation, timing, and transmission rate (leaving frames and addresses to higher layers).

## Signals, bit rate and symbol rate

**Encoding** maps bits onto signal patterns the receiver can distinguish. **Bit rate** counts bits per second, while **symbol rate (baud)** counts signal symbols per second; because one symbol can carry multiple bits, 1,000 symbols/s carrying 2 bits each equals 2,000 bits/s.

Two classic formulas bound maximum data rate for a channel of bandwidth $B$ Hz. For a **noiseless** channel with $L$ discrete signal levels, **Nyquist's theorem** gives $C = 2B \log_2 L$ bits per second. For a **noisy** channel with linear signal-to-noise ratio $\mathrm{SNR}$ (where $\mathrm{SNR}_{\mathrm{dB}} = 10 \log_{10}(\mathrm{SNR})$), **Shannon's capacity** gives:

$$
C = B \log_2(1 + \mathrm{SNR})
$$

Baseband links use line coding (such as NRZ or Manchester), while wireless and carrier links modulate amplitude, frequency or phase (ASK, FSK, PSK, QAM). Multiple streams can share one physical medium using **FDM** (frequency bands), **TDM** (time slots) or **WDM** (optical wavelengths).

## Timing and signal quality

Sender and receiver need **synchronization** so the receiver samples each bit or symbol at the right boundary, while noise and distance attenuation degrade signal quality along the way. Detecting or retransmitting corrupted data happens in higher layers.

Sources: [Signals, encoding and links](https://intronetworks.cs.luc.edu/current2/html/links.html).
