### Physical layer responsibilities

The **physical layer** sends and receives raw bits as electrical, light or radio signals. It defines how a link represents bits, times their transmission and carries them through a physical medium. Frames and addresses belong to higher layers.

### Signals, bit rate and symbol rate

**Encoding** maps bits to signal patterns that the receiver can recognize. **Bit rate** measures bits sent per second; **symbol rate (baud)** measures signal symbols sent per second. One symbol can represent several bits. Thus, the bit rate and symbol rate can differ. For example, 1,000 symbols per second carrying two bits each gives 2,000 bits per second.

### Timing and signal quality

Sender and receiver need **synchronization** so the receiver knows where each bit or symbol begins. Noise can distort a signal, and attenuation weakens it over distance. These effects can make bit recovery less reliable. Error detection and retransmission are handled elsewhere in the stack.

Sources: [Signals, encoding and links](https://intronetworks.cs.luc.edu/current2/html/links.html).
