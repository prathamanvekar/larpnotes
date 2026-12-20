import { ipv4Subnet, transmissionDelay, hammingOriginal, hammingSyndrome, rsaToy } from '../lib/networks';

const get = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) => root.querySelector<T>(selector)!;
const subnet = document.querySelector<HTMLElement>('[data-network-subnet]');
if (subnet) {
  const address = get<HTMLInputElement>(subnet,'[data-address]');
  const prefix = get<HTMLInputElement>(subnet,'[data-prefix]');
  get(subnet,'[data-subnet-form]').addEventListener('submit',event => {
    event.preventDefault();
    try {
      if (prefix.value.trim()==='') throw new Error('Enter a whole prefix length from 0 to 32.');
      const p = Number(prefix.value), result = ipv4Subnet(address.value,p);
      get(subnet,'[data-error]').textContent='';
      address.removeAttribute('aria-invalid'); prefix.removeAttribute('aria-invalid');
      const rows = [ ['Mask',result.mask], ['Network',result.network], [p<31?'Broadcast':'Last address',result.last], [p===32?'Addresses':'Usable hosts',String(result.usable)] ];
      const results = get(subnet,'[data-results]'); results.replaceChildren();
      rows.forEach(([label,value]) => {
        const group=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=label; dd.textContent=value; group.append(dt,dd); results.append(group);
      });
      const bits=get(subnet,'[data-bits]'); bits.replaceChildren();
      result.bits.split('').forEach((bit,i) => { const span=document.createElement('span'); span.textContent=bit; span.classList.toggle('prefix-bit',i<p); bits.append(span); });
      get(subnet,'[data-status]').textContent=`/${p}: ${p} prefix bits, ${32-p} host bits. ${result.size.toLocaleString('en-US')} total addresses. ${result.special || `Ordinary host range: ${result.firstHost} to ${result.lastHost}.`} Address arithmetic only; special-use ranges may have additional allocation restrictions.`;
    } catch(error) {
      get(subnet,'[data-error]').textContent=`${error instanceof Error ? error.message : 'Check the address and prefix.'} Results below remain from the last valid calculation.`;
      address.setAttribute('aria-invalid','true'); prefix.setAttribute('aria-invalid','true');
    }
  });
}
const delay=document.querySelector<HTMLElement>('[data-network-delay]');
if(delay) {
  const rate=get<HTMLSelectElement>(delay,'[data-rate]');
  rate.addEventListener('change',()=>{
    const time=transmissionDelay(1500,Number(rate.value));
    get(delay,'[data-serialization]').style.setProperty('--bar',`${time/20*100}%`);
    get(delay,'[data-status]').textContent=`Transmission: ${time.toFixed(3).replace(/0+$/,'').replace(/\.$/,'')} ms. Propagation: 20 ms. Total: ${(20+time).toFixed(3).replace(/0+$/,'').replace(/\.$/,'')} ms. Capacity changed serialization, not propagation. Both bars use the same time scale.`;
  });
}
const hamming=document.querySelector<HTMLElement>('[data-network-hamming]');
if(hamming) {
  let bits=[...hammingOriginal];
  const buttons=Array.from(hamming.querySelectorAll<HTMLButtonElement>('[data-bit]'));
  const reset=get<HTMLButtonElement>(hamming,'[data-hamming-reset]');
  const update=()=>{
    const result=hammingSyndrome(bits);
    const changed=bits.filter((bit,i)=>bit!==hammingOriginal[i]).length;
    buttons.forEach((button,i)=>{
      button.textContent=String(bits[i]);
      button.setAttribute('aria-label',`Flip bit ${i+1}${[0,1,3].includes(i)?' (parity)':' (data)'}, value ${bits[i]}`);
      button.setAttribute('aria-pressed',String(bits[i]!==hammingOriginal[i]));
    });
    reset.disabled=changed===0;
    const checks=result.checks.map((value,i)=>`check ${[1,2,4][i]} ${value?'fails':'passes'}`).join(', ');
    const diagnosis=changed>1 ? 'The simulator knows multiple bits were changed. The syndrome may falsely point to a single position; a real receiver cannot infer the error count from this syndrome alone.' : result.position ? `Assuming one flipped bit, position ${result.position} is wrong; flipping it back restores the codeword.` : 'No error is indicated.';
    get(hamming,'[data-status]').textContent=`${checks}. Syndrome ${result.position.toString(2).padStart(3,'0')}: ${diagnosis}`;
  };
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{bits[i]^=1;update();}));
  reset.addEventListener('click',()=>{bits=[...hammingOriginal];update();});
}
const rsa=document.querySelector<HTMLElement>('[data-network-rsa]');
if(rsa) get(rsa,'[data-rsa-form]').addEventListener('submit',event=>{
  event.preventDefault();
  const input=get<HTMLInputElement>(rsa,'[data-message-input]');
  try {
    if(input.value.trim()==='') throw new Error('Enter a whole message value from 0 to 32.');
    const message=Number(input.value),result=rsaToy(message);
    input.removeAttribute('aria-invalid');
    get(rsa,'[data-ciphertext]').textContent=String(result.ciphertext);
    get(rsa,'[data-recovered]').textContent=String(result.recovered);
    get(rsa,'[data-status]').textContent=`${message} encrypts to ${result.ciphertext}; ${result.ciphertext} decrypts to ${result.recovered}. Textbook arithmetic only; these keys and raw operations are insecure.`;
  } catch(error) {
    input.setAttribute('aria-invalid','true');
    get(rsa,'[data-status]').textContent=`${error instanceof Error?error.message:'Check the message.'} Results remain from the last valid calculation.`;
  }
});
