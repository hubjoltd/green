import { useRef } from "react";
import { motion } from "framer-motion";
import { Star, Heart } from "lucide-react";

const CUSTOMERS = [
  { img: "/customer-1.png",  name: "Priya S.",    city: "Mumbai",    rating: 5, text: "Best ghee I've ever tasted! Pure and aromatic." },
  { img: "/customer-2.png",  name: "Ravi K.",     city: "Delhi",     rating: 5, text: "My family loves it. Will order again!" },
  { img: "/customer-3.png",  name: "Anita M.",    city: "Bangalore", rating: 5, text: "Exactly like homemade. Absolutely authentic." },
  { img: "/customer-4.png",  name: "Suresh P.",   city: "Chennai",   rating: 5, text: "Ghee quality is top-notch. Highly recommend!" },
  { img: "/customer-5.png",  name: "Deepa R.",    city: "Hyderabad", rating: 5, text: "Rich taste, melts perfectly. Love it!" },
  { img: "/customer-6.png",  name: "Mohan V.",    city: "Pune",      rating: 5, text: "Pure and natural. Noticed the difference instantly." },
  { img: "/customer-7.jpg",  name: "Kavita J.",   city: "Jaipur",    rating: 5, text: "Grandma approved! That says everything." },
  { img: "/customer-8.png",  name: "Arjun T.",    city: "Ahmedabad", rating: 5, text: "Great packaging, fresh product. Superb!" },
  { img: "/customer-9.png",  name: "Meena L.",    city: "Kolkata",   rating: 5, text: "Amazing aroma. Goes perfectly with rotis." },
  { img: "/customer-10.png", name: "Vikram N.",   city: "Lucknow",   rating: 5, text: "Authentic Bilona ghee at its finest!" },
  { img: "/customer-11.png", name: "Sonal D.",    city: "Surat",     rating: 5, text: "Very happy with the quality and delivery." },
  { img: "/customer-12.jpg", name: "Ramesh B.",   city: "Nagpur",    rating: 5, text: "Pure A2 taste. My go-to brand from now on." },
];

const ROW_A = [...CUSTOMERS.slice(0, 6), ...CUSTOMERS.slice(0, 6)];
const ROW_B = [...CUSTOMERS.slice(6), ...CUSTOMERS.slice(6)];

function CustomerCard({ c }: { c: typeof CUSTOMERS[0] }) {
  return (
    <div className="flex-shrink-0 w-64 mx-3">
      <div className="bg-white rounded-3xl p-5 shadow-md border border-amber-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
        <div className="flex items-center gap-3 mb-3">
          <div className="relative">
            <img
              src={c.img}
              alt={c.name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-yellow-300 group-hover:border-yellow-400 transition-colors"
            />
            <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-0.5">
              <Heart className="w-3 h-3 text-white fill-white" />
            </div>
          </div>
          <div>
            <div className="font-bold text-gray-900 text-sm leading-tight">{c.name}</div>
            <div className="text-xs text-gray-400">{c.city}</div>
            <div className="flex mt-1">
              {[1,2,3,4,5].map(s => (
                <Star key={s} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
          </div>
        </div>
        <p className="text-sm text-gray-600 leading-snug italic">"{c.text}"</p>
        <div className="mt-3 flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
          <span className="text-xs text-green-600 font-semibold">Verified Purchase</span>
        </div>
      </div>
    </div>
  );
}

function InfiniteRow({ items, direction }: { items: typeof ROW_A; direction: "left" | "right" }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardW = 256 + 24; // w-64 + mx-3*2
  const totalW = cardW * (items.length / 2);

  return (
    <div className="overflow-hidden relative">
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#fdf5e8] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#fdf5e8] to-transparent z-10 pointer-events-none" />
      <motion.div
        ref={trackRef}
        className="flex"
        animate={{ x: direction === "left" ? [-totalW, 0] : [0, -totalW] }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: "linear",
          repeatType: "loop",
        }}
        style={{ willChange: "transform" }}
      >
        {items.map((c, i) => (
          <CustomerCard key={i} c={c} />
        ))}
      </motion.div>
    </div>
  );
}

export default function HappyCustomersSlider() {
  return (
    <section className="mt-16 mb-6 overflow-hidden">
      {/* Header */}
      <div className="text-center mb-10 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center gap-2 bg-yellow-100 text-yellow-700 text-xs font-bold px-4 py-1.5 rounded-full mb-4 border border-yellow-200">
            <Heart className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
            HAPPY CUSTOMERS
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-dark-green mb-2">
            10,000+ Families Love Us
          </h2>
          <p className="text-gray-500 text-base max-w-md mx-auto">
            Real people, real results. See why families across India trust Milk Crop for pure A2 ghee.
          </p>

          {/* Stats */}
          <div className="flex justify-center gap-8 mt-7">
            {[
              { val: "4.9★", label: "Avg Rating" },
              { val: "10K+", label: "Orders Placed" },
              { val: "98%", label: "Happy Customers" },
            ].map(({ val, label }) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4 }}
                className="text-center"
              >
                <div className="text-2xl font-black text-dark-green">{val}</div>
                <div className="text-xs text-gray-400 font-medium">{label}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Sliders */}
      <div className="space-y-5 py-2 bg-gradient-to-br from-amber-50 via-[#fdf5e8] to-yellow-50 py-8 rounded-3xl mx-4">
        <InfiniteRow items={ROW_A} direction="left" />
        <InfiniteRow items={ROW_B} direction="right" />
      </div>
    </section>
  );
}
