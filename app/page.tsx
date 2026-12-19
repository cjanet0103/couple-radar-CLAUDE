import RadarView from "@/components/RadarView";
import { getCongestion, getPlaces, getSpots } from "@/lib/data";

export default function Home() {
  return <RadarView spots={getSpots()} places={getPlaces()} congestion={getCongestion()} />;
}
