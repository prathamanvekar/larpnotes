# Physical layer

## Physical layer responsibilities

The **physical layer** sends and receives raw bits as electrical, light or radio signals. It defines how a link represents bits, times their transmission and carries them through a physical medium. Frames and addresses belong to higher layers.

## Signals, bit rate and symbol rate

**Encoding** maps bits to signal patterns that a receiver can recognize. **Bit rate** measures bits sent per second; **symbol rate (baud)** measures signal symbols sent per second. One symbol can represent several bits, so these rates need not be equal. For example, 1,000 symbols per second carrying two bits each gives 2,000 bits per second.

Two classic limits bound data rate across a channel of bandwidth $B$ Hz. For a **noiseless** channel with $L$ discrete signal levels, **Nyquist's theorem** gives $C = 2B \log_2 L$ bits per second. For a **noisy** channel with linear signal-to-noise ratio $\mathrm{SNR}$ (where $\mathrm{SNR}_{\mathrm{dB}} = 10 \log_{10}(\mathrm{SNR})$), **Shannon's capacity** is:

$$
C = B \log_2(1 + \mathrm{SNR})
$$

Baseband links rely on line coding (such as NRZ or Manchester), whereas carrier and wireless links modulate amplitude, frequency or phase (ASK, FSK, PSK, QAM). Multiple streams share a physical medium through **FDM** (frequency bands), **TDM** (time slots) or **WDM** (optical wavelengths).

## Timing and signal quality

Sender and receiver need **synchronization** so the receiver knows where each bit or symbol begins. Noise can distort a signal, and attenuation weakens it over distance. These affect how reliably bits can be recovered; error detection and retransmission are handled elsewhere in the stack.

Sources: [Signals, encoding and links](https://intronetworks.cs.luc.edu/current2/html/links.html).
