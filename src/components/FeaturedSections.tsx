import { Link } from "react-router-dom";
import { Trophy, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useTournamentEnabled } from "@/hooks/useTournamentEnabled";

export function FeaturedSections() {
  const { enabled: tournamentEnabled } = useTournamentEnabled();
  if (!tournamentEnabled) return null;

  return (
    <section className="py-16 px-4">
      <div className="container mx-auto max-w-3xl">
        {/* Tournament Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <Link
            to="/tournament"
            className="group block relative overflow-hidden rounded-xl border border-primary/20 bg-card p-8 h-full transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full" />
            <Trophy className="h-10 w-10 text-primary mb-4" />
            <h2 className="font-display text-2xl font-bold text-foreground mb-2">
              Grassroots Cup 2027
            </h2>
            <p className="text-muted-foreground text-sm mb-6 max-w-sm">
              Enter your club team for the PAFC Grassroots Cup on 12, 13, 19 and 20 June 2027. Every player must be registered to the team they play for.
            </p>
            <span className="inline-flex items-center gap-2 text-primary font-display text-sm tracking-wider group-hover:gap-3 transition-all">
              View Grassroots Cup <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
