"use client";

import {
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useTheme } from "next-themes";

interface RadarChartProps {
  data: {
    skillMatch: number;
    experienceMatch: number;
    educationMatch: number;
  };
  className?: string;
  showTooltip?: boolean;
}

export function ScoreRadarChart({
  data,
  className,
  showTooltip = true,
}: RadarChartProps) {
  const { theme } = useTheme();

  const chartData = [
    { subject: "技能匹配", value: data.skillMatch, fullMark: 100 },
    { subject: "经验相关", value: data.experienceMatch, fullMark: 100 },
    { subject: "教育背景", value: data.educationMatch, fullMark: 100 },
  ];

  const strokeColor =
    theme === "dark" ? "hsl(217.2, 91.2%, 59.8%)" : "hsl(221.2, 83.2%, 53.3%)";
  const fillColor =
    theme === "dark" ? "hsl(217.2, 91.2%, 59.8%)" : "hsl(221.2, 83.2%, 53.3%)";

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={300}>
        <RechartsRadarChart data={chartData}>
          <PolarGrid
            className="stroke-muted"
            stroke="hsl(var(--border))"
          />
          <PolarAngleAxis
            dataKey="subject"
            className="text-xs"
            tick={{
              fill: "hsl(var(--muted-foreground))",
              fontSize: 12,
            }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            className="text-xs"
            tick={{
              fill: "hsl(var(--muted-foreground))",
              fontSize: 10,
            }}
          />
          <Radar
            name="评分"
            dataKey="value"
            stroke={strokeColor}
            fill={fillColor}
            fillOpacity={0.3}
            strokeWidth={2}
          />
          {showTooltip && (
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                color: "hsl(var(--card-foreground))",
                fontSize: "12px",
              }}
              formatter={(value: number) => [`${Math.round(value)} 分`, "评分"]}
            />
          )}
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
