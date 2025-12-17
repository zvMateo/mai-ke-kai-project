import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Bed } from "lucide-react";
import type { Room } from "@/types/database";

interface RoomsSectionProps {
  rooms: Room[];
  totalBeds: number;
  roomTypes: number;
}

// Mapping for room type badges
const roomBadges: Record<string, string | null> = {
  dorm: "Best Value",
  private: "Popular",
  family: null,
  female: "Women Only",
};

// Fallback images for rooms without images
const fallbackImages: Record<string, string> = {
  dorm: "/modern-surf-hostel-dorm-room-with-wooden-bunk-beds.jpg",
  private: "/cozy-private-room-with-king-bed-tropical-decor-and.jpg",
  family: "/spacious-family-room-with-two-beds-tropical-style-.jpg",
  female: "/bright-female-dorm-room-with-curtained-beds-and-pl.jpg",
};

export function RoomsSection({
  rooms,
  totalBeds,
  roomTypes,
}: RoomsSectionProps) {
  // Show message if no rooms configured
  if (rooms.length === 0) {
    return (
      <section id="rooms" className="py-24 bg-background">
        <div className="container mx-auto px-4 text-center">
          <span className="text-primary font-medium text-sm uppercase tracking-wider">
            Accommodation
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mt-2 mb-4">
            Find Your Perfect Stay
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
            Our rooms are being prepared. Check back soon!
          </p>
          <Link href="/booking">
            <Button>Check Availability</Button>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section id="rooms" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="text-primary font-medium text-sm uppercase tracking-wider">
            Accommodation
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-foreground mt-2 mb-4">
            Find Your Perfect Stay
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            From social dorms to private retreats, we have the perfect space for
            every type of traveler.
          </p>
        </div>

        {/* Rooms Grid - Now using real data from Supabase */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {rooms.map((room) => {
            const badge = roomBadges[room.type] || null;
            const imageUrl =
              room.main_image ||
              fallbackImages[room.type] ||
              "/placeholder.svg";
            const amenities = room.amenities || [];

            return (
              <Card
                key={room.id}
                className="group overflow-hidden border-0 shadow-lg hover:shadow-xl transition-shadow duration-300"
              >
                <div className="relative h-64 overflow-hidden">
                  <Image
                    src={imageUrl || "/placeholder.svg"}
                    alt={room.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {badge && (
                    <Badge className="absolute top-4 left-4 bg-primary text-white">
                      {badge}
                    </Badge>
                  )}
                </div>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-heading text-xl font-bold text-foreground">
                      {room.name}
                    </h3>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-primary">
                        {room.sell_unit === "bed" ? "From $25" : "From $85"}
                      </span>
                      <span className="text-muted-foreground text-sm">
                        /{room.sell_unit}/night
                      </span>
                    </div>
                  </div>

                  <p className="text-muted-foreground mb-4 line-clamp-2">
                    {room.description ||
                      `${
                        room.type === "dorm"
                          ? "Shared dormitory"
                          : "Private room"
                      } with ${room.capacity} capacity.`}
                  </p>

                  <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      Up to {room.capacity}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bed className="w-4 h-4" />
                      {room.sell_unit === "bed"
                        ? `${room.capacity} beds`
                        : "Private"}
                    </span>
                  </div>

                  {amenities.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {amenities.slice(0, 4).map((amenity) => (
                        <Badge
                          key={amenity}
                          variant="secondary"
                          className="text-xs"
                        >
                          {amenity}
                        </Badge>
                      ))}
                      {amenities.length > 4 && (
                        <Badge variant="secondary" className="text-xs">
                          +{amenities.length - 4} more
                        </Badge>
                      )}
                    </div>
                  )}

                  <Link href={`/booking?room=${room.id}`}>
                    <Button className="w-full bg-transparent" variant="outline">
                      View & Book
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Stats Bar - Now using real data */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 bg-primary/5 rounded-2xl p-8">
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">
              {totalBeds}
            </p>
            <p className="text-muted-foreground text-sm">Total Beds</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">
              {roomTypes}
            </p>
            <p className="text-muted-foreground text-sm">Room Types</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">3pm</p>
            <p className="text-muted-foreground text-sm">Check-in</p>
          </div>
          <div className="text-center">
            <p className="font-heading text-4xl font-bold text-primary">11am</p>
            <p className="text-muted-foreground text-sm">Check-out</p>
          </div>
        </div>
      </div>
    </section>
  );
}
