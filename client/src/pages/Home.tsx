import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { FeatureShowcase } from "@/components/FeatureShowcase";
import { MapContainer } from "@/components/MapContainer";
import { LocationCard } from "@/components/LocationCard";
import { RoutePanel } from "@/components/RoutePanel";
import { ObstacleReportDialog } from "@/components/ObstacleReportDialog";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { SearchDialog } from "@/components/SearchDialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Location, Obstacle, InsertObstacle, RouteResponse } from "@shared/schema";

export default function Home() {
  const [travelMode, setTravelMode] = useState<'walking' | 'bicycling'>('walking');
  const [selectedRoute, setSelectedRoute] = useState<RouteResponse | null>(null);
  const [obstacleDialogOpen, setObstacleDialogOpen] = useState(false);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: locations = [], isLoading: locationsLoading } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  const { data: obstacles = [] } = useQuery<Obstacle[]>({
    queryKey: ['/api/obstacles'],
  });

  const reportObstacleMutation = useMutation({
    mutationFn: async (obstacle: InsertObstacle) => {
      return await apiRequest('POST', '/api/obstacles', obstacle);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/obstacles'] });
      toast({
        title: "Obstacle reported",
        description: "Thank you for helping keep campus navigation up to date.",
      });
      setObstacleDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit obstacle report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleGetDirections = async (location: Location) => {
    toast({
      title: "Calculating route...",
      description: `Finding ${travelMode} directions to ${location.name}`,
    });

    const mockRoute: RouteResponse = {
      distance: "1.2 km",
      duration: travelMode === 'walking' ? "15 min" : "8 min",
      steps: [
        {
          instruction: "Head <b>north</b> on Campus Drive",
          distance: "200 m",
          duration: "2 min",
          maneuver: "straight",
        },
        {
          instruction: "Turn <b>right</b> onto Academic Way",
          distance: "450 m",
          duration: "5 min",
          maneuver: "turn-right",
        },
        {
          instruction: "Turn <b>left</b> at the library",
          distance: "300 m",
          duration: "4 min",
          maneuver: "turn-left",
        },
        {
          instruction: `Destination will be on your <b>right</b>: ${location.name}`,
          distance: "250 m",
          duration: "3 min",
        },
      ],
      overview_polyline: "",
    };

    setTimeout(() => {
      setSelectedRoute(mockRoute);
    }, 500);
  };

  const handleSearch = (query: string) => {
    setSearchDialogOpen(true);
  };

  if (locationsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading campus data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        onFindLocation={() => setSearchDialogOpen(true)}
        onReportObstacle={() => setObstacleDialogOpen(true)}
        onFeedback={() => setFeedbackDialogOpen(true)}
      />

      <main className="pt-16">
        <HeroSection onSearch={handleSearch} />
        
        <FeatureShowcase />

        <section className="py-12 px-4 md:px-6 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8 text-center">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">Interactive Campus Map</h2>
              <p className="text-muted-foreground">
                Explore UMBC campus locations and get directions
              </p>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1">
                <MapContainer
                  locations={locations}
                  obstacles={obstacles}
                  selectedRoute={selectedRoute}
                  travelMode={travelMode}
                  onTravelModeChange={setTravelMode}
                />
              </div>

              {selectedRoute && (
                <RoutePanel
                  route={selectedRoute}
                  mode={travelMode}
                  onClose={() => setSelectedRoute(null)}
                />
              )}
            </div>
          </div>
        </section>

        <section className="py-12 px-4 md:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8">
              <h2 className="text-2xl md:text-3xl font-bold mb-2">Popular Locations</h2>
              <p className="text-muted-foreground">
                Quick access to frequently visited campus destinations
              </p>
            </div>

            {locations.length === 0 ? (
              <div className="text-center py-12">
                <span className="material-icons text-6xl text-muted mb-4 block">location_off</span>
                <p className="text-muted-foreground">No locations available</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {locations.slice(0, 6).map((location) => (
                  <LocationCard
                    key={location.id}
                    location={location}
                    onGetDirections={handleGetDirections}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-card border-t border-border py-8 px-4 md:px-6">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          <p>&copy; 2024 UMBC Campus Navigator. All rights reserved.</p>
          <p className="mt-2">Navigate the University of Maryland, Baltimore County with confidence.</p>
        </div>
      </footer>

      <ObstacleReportDialog
        open={obstacleDialogOpen}
        onOpenChange={setObstacleDialogOpen}
        onSubmit={(obstacle) => reportObstacleMutation.mutate(obstacle)}
        isSubmitting={reportObstacleMutation.isPending}
      />

      <FeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
      />

      <SearchDialog
        open={searchDialogOpen}
        onOpenChange={setSearchDialogOpen}
        locations={locations}
        onSelectLocation={handleGetDirections}
      />
    </div>
  );
}
