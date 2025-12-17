import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, Mail, Clock, Plane } from "lucide-react";

export function LocationSection() {
  return (
    <section id="location" className="py-24 bg-card">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="text-primary font-medium text-sm uppercase tracking-wider">
            Location
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mt-2 mb-4">
            Find Us in Paradise
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Located on Costa Rica's stunning Pacific coast, just steps from
            world-class surf breaks.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Map / Image */}
          <div className="relative h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-xl">
            <Image
              src="/placeholder.svg?height=500&width=600"
              alt="Mai Ke Kai location"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Button className="bg-white text-deep hover:bg-white/90">
                  <MapPin className="w-4 h-4 mr-2" />
                  Open in Google Maps
                </Button>
              </a>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-8">
            {/* Address */}
            <div className="flex gap-4">
              <div className="shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Address</h3>
                <p className="text-muted-foreground">
                  Playa Tamarindo, Guanacaste
                  <br />
                  Costa Rica, 50309
                </p>
              </div>
            </div>

            {/* Getting Here */}
            <div className="flex gap-4">
              <div className="shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Plane className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Getting Here
                </h3>
                <p className="text-muted-foreground">
                  45 min from Liberia Airport (LIR)
                  <br />4 hours from San Jose Airport (SJO)
                </p>
              </div>
            </div>

            {/* Contact */}
            <div className="flex gap-4">
              <div className="shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Phone className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Contact</h3>
                <p className="text-muted-foreground">
                  +506 8888-8888
                  <br />
                  hello@maikekai.com
                </p>
              </div>
            </div>

            {/* Hours */}
            <div className="flex gap-4">
              <div className="shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Reception Hours
                </h3>
                <p className="text-muted-foreground">
                  Daily: 7:00 AM - 10:00 PM
                  <br />
                  Check-in: 3:00 PM | Check-out: 11:00 AM
                </p>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-4 flex flex-col sm:flex-row gap-4">
              <Link href="/booking">
                <Button size="lg" className="w-full sm:w-auto">
                  Book Your Stay
                </Button>
              </Link>
              <a href="mailto:hello@maikekai.com">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto bg-transparent"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Contact Us
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
