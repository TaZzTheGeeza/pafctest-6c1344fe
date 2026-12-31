import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, ChevronRight, Smartphone, Sparkles, Heart } from "lucide-react";
import heroBg from "@/assets/hero-bg-player-replaced.jpg";
import { usePresentationEnabled } from "@/hooks/usePresentationEnabled";
import { useTournamentEnabled } from "@/hooks/useTournamentEnabled";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import remembrancePoppy from "@/assets/seasonal/remembrance-poppy.png";
import { useNicuHomepageEnabled } from "@/hooks/useNicuHomepageEnabled";
import { ChristmasScenery } from "@/components/ChristmasScenery";

export function HeroSection() {
  const { enabled: presentationEnabled } = usePresentationEnabled();
  const { enabled: tournamentEnabled } = useTournamentEnabled();
  const { theme } = useSeasonalTheme();
  const { enabled: nicuEnabled } = useNicuHomepageEnabled();
  return (
    <section className={`relative min-h-[90vh] flex items-end justify-center overflow-hidden ${theme === "christmas" ? "christmas-home" : ""}`}>
      <div
        className="absolute inset-0 bg-cover"
        style={{ backgroundImage: `url(${heroBg})`, backgroundPosition: 'center 15%' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/30 to-background/95" />
      {theme === "christmas" && <ChristmasScenery placement="top" />}

      <div className="relative z-10 container mx-auto px-4 text-center pb-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="flex flex-col items-center"
        >
          {theme === "remembrance" && <img src={remembrancePoppy} alt="Remembrance poppy" width={512} height={512} className="remembrance-hero-poppy" />}
          {theme === "christmas" && (
            <div className="christmas-greeting">
              <p className="christmas-greeting-title">Merry Christmas</p>
            </div>
          )}
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold font-display mb-2 mt-8 tracking-tight">
            <span className="text-gold-gradient text-center">PETERBOROUGH</span>
            <br />
            <span className="text-foreground">Athletic FC</span>
          </h1>
          <p className="text-xs md:text-sm font-display text-primary tracking-[0.3em] mb-6">The Lions · Est. 2020</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 flex-wrap">
            {nicuEnabled && (
              <Button
                size="lg"
                className="h-auto min-h-12 max-w-full whitespace-normal bg-gold-gradient text-primary-foreground font-display tracking-wider hover:opacity-90 transition-opacity shadow-[0_0_24px_hsl(var(--primary)/0.5)] animate-pulse hover:animate-none"
                asChild
              >
                <Link to="/nicu-christmas#give">
                  <Heart className="w-5 h-5 mr-2 shrink-0" />
                  Support our NICU Christmas collection
                </Link>
              </Button>
            )}
            {tournamentEnabled && (
              <Button
                size="lg"
                className="bg-gold-gradient text-primary-foreground font-display tracking-wider hover:opacity-90 transition-opacity"
                asChild
              >
                <Link to="/tournament">
                  <Trophy className="w-5 h-5 mr-2" />
                  Grassroots Cup
                </Link>
              </Button>
            )}
            {presentationEnabled && (
              <Button
                size="lg"
                className="bg-gold-gradient text-primary-foreground font-display tracking-wider hover:opacity-90 transition-opacity"
                asChild
              >
                <Link to="/presentation">
                  <Sparkles className="w-5 h-5 mr-2" />
                  Presentation Evening
                </Link>
              </Button>
            )}
            <Button

              size="lg"
              variant="outline"
              className="border-primary text-primary font-display tracking-wider hover:bg-primary hover:text-primary-foreground transition-colors animate-pulse hover:animate-none"
              asChild
            >
              <Link to="/install">
                <Smartphone className="w-5 h-5 mr-2" />
                Get the PAFC App
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <ChevronRight className="w-6 h-6 text-muted-foreground rotate-90" />
      </motion.div>
    </section>
  );
}
