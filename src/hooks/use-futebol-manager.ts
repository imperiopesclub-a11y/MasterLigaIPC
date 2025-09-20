
"use client";

import { useState, useEffect, useMemo } from "react";
import { calculateStandings } from "@/lib/utils";
import { initialTeams, initialMatches, type Team, type Match, type Standing } from "@/lib/initial-data";


export const useFutebolManager = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      const storedTeams = localStorage.getItem("fm_teams");
      const storedMatches = localStorage.getItem("fm_matches");

      if (storedTeams && storedMatches) {
        setTeams(JSON.parse(storedTeams));
        setMatches(JSON.parse(storedMatches));
      } else {
        // Set initial data if nothing is in local storage
        setTeams(initialTeams);
        setMatches(initialMatches);
      }
    } catch (error) {
      // If error (e.g. in SSR), use initial data
      console.warn("Could not parse localStorage data, using initial data.", error);
      setTeams(initialTeams);
      setMatches(initialMatches);
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("fm_teams", JSON.stringify(teams));
    }
  }, [teams, isInitialized]);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("fm_matches", JSON.stringify(matches));
    }
  }, [matches, isInitialized]);

  const addTeam = (name: string) => {
    const newTeam: Team = { id: crypto.randomUUID(), name };
    setTeams((prev) => [...prev, newTeam]);
  };

  const scheduleMatch = (teamAId: string, teamBId: string, date: string) => {
    const newMatch: Match = {
      id: crypto.randomUUID(),
      teamAId,
      teamBId,
      date,
      status: "scheduled",
    };
    setMatches((prev) => [...prev, newMatch]);
  };

  const recordResult = (matchId: string, scoreA: number, scoreB: number) => {
    setMatches((prev) =>
      prev.map((match) =>
        match.id === matchId
          ? { ...match, scoreA, scoreB, status: "finished" }
          : match
      )
    );
  };

  const upcomingMatches = useMemo(
    () =>
      matches
        .filter((m) => m.status === "scheduled")
        .sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        ),
    [matches]
  );

  const finishedMatches = useMemo(
    () =>
      matches
        .filter((m) => m.status === "finished")
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
    [matches]
  );

  const standings = useMemo(
    () => calculateStandings(teams, finishedMatches),
    [teams, finishedMatches]
  );

  return {
    teams,
    addTeam,
    matches,
    scheduleMatch,
    recordResult,
    upcomingMatches,
    finishedMatches,
    standings,
  };
};
