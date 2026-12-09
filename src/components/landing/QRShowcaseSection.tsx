import { Frame, Image, Palette } from 'lucide-react';
import { motion } from './lite-motion';
import { SectionHeader } from './SectionHeader';

const OPTIONS = [
  { title: 'Brand colors', desc: 'Match the QR code to your exact hex codes', icon: Palette },
  { title: 'Logo in the center', desc: 'Place your restaurant logo in the middle of the code', icon: Image },
  { title: 'Frame styles', desc: 'Add a "Scan to view menu" frame automatically', icon: Frame },
];

export function QRShowcaseSection() {
  return (
    <section className="py-12 md:py-20 lg:py-24 px-4">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-20 items-center">
        {/* A table card holding the QR code */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.4 }}
          className="order-2 lg:order-1 flex justify-center"
        >
          <div className="w-full max-w-[340px] rounded-2xl bg-card border border-border p-6 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
            <div className="rounded-xl bg-white p-5 border border-black/5">
              <img
                loading="lazy"
                decoding="async"
                src="/Landing/opt/spice-garden-qr.webp"
                alt="QR code for the Spice Garden Kitchen menu"
                width="640"
                height="640"
                className="w-full h-auto"
              />
            </div>
            <p className="mt-5 text-center text-lg font-medium">Scan to view menu</p>
            <p className="mt-1 text-center text-sm text-muted-foreground">Spice Garden Kitchen</p>
          </div>
        </motion.div>

        <div className="order-1 lg:order-2">
          <SectionHeader label="QR codes" title="A QR code that looks like your place" align="left" className="mb-8">
            Skip the plain black-and-white square. Use your brand colors and logo, and frame it for the table.
          </SectionHeader>

          <ul className="divide-y divide-border border-y border-border">
            {OPTIONS.map(({ title, desc, icon: Icon }) => (
              <li key={title} className="flex gap-4 py-5">
                <Icon className="w-[18px] h-[18px] mt-0.5 text-muted-foreground shrink-0" strokeWidth={1.5} />
                <div>
                  <h3 className="text-base font-medium mb-1">{title}</h3>
                  <p className="text-muted-foreground">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
