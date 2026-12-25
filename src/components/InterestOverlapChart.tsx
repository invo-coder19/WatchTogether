"use client";

import React from "react";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const MEMBER_COLORS = ["#8B5CF6", "#3B82F6", "#EC4899", "#10B981", "#F59E0B"];

interface OverlapProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  overlap: any;
}

export function InterestOverlapChart({ overlap }: OverlapProps) {
  if (!overlap || !overlap.genreChartData?.length) {
    return (
      <div className="p-8 rounded-2xl glass-panel text-center text-sm text-[var(--muted)]">
        Add more favorite genres to members&apos; profiles to visualize taste overlap.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="p-5 rounded-2xl glass-panel space-y-3">
        <div>
          <h4 className="font-semibold text-sm">Genre Taste Radar</h4>
          <p className="text-xs text-[var(--muted)]">
            Collective affinity across your group&apos;s top genres
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={overlap.genreChartData}>
              <PolarGrid stroke="rgba(255,255,255,0.12)" />
              <PolarAngleAxis
                dataKey="genre"
                tick={{ fill: "#9898b0", fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  background: "#14141f",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Radar
                name="Group Avg"
                dataKey="groupScore"
                stroke="#8B5CF6"
                fill="#8B5CF6"
                fillOpacity={0.35}
              />
              {(overlap.memberNames ?? []).slice(0, 3).map((m: string, idx: number) => (
                <Radar
                  key={m}
                  name={m}
                  dataKey={m}
                  stroke={MEMBER_COLORS[(idx + 1) % MEMBER_COLORS.length]}
                  fill={MEMBER_COLORS[(idx + 1) % MEMBER_COLORS.length]}
                  fillOpacity={0.12}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="p-5 rounded-2xl glass-panel space-y-3">
        <div>
          <h4 className="font-semibold text-sm">Common Genre Overlap</h4>
          <p className="text-xs text-[var(--muted)]">
            Percentage of group members who share each favorite genre
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overlap.genreChartData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: "#9898b0", fontSize: 11 }} />
              <YAxis
                dataKey="genre"
                type="category"
                width={85}
                tick={{ fill: "#d4d4e3", fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: number) => [`${value}%`, "Overlap"]}
                contentStyle={{
                  background: "#14141f",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="groupScore" fill="#3B82F6" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
