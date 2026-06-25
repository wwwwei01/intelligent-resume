"use client";

import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import { useTheme } from "next-themes";

interface BarChartProps {
  data: {
    skillMatch: number;
    experienceMatch: number;
    educationMatch: number;
    overallScore: number;
  };
  className?: string;
}

export function ScoreBarChart({ data, className }: BarChartProps) {
  const { theme } = useTheme();

  const chartData = [
    {
      name: "技能匹配",
      value: Math.round(data.skillMatch),
      color:
        theme === "dark" ? "hsl(217.2, 91.2%, 59.8%)" : "hsl(221, 83%, 53%)",
    },
    {
      name: "经验相关",
      value: Math.round(data.experienceMatch),
      color:
        theme === "dark" ? "hsl(142.1, 70.6%, 45.3%)" : "hsl(142, 71%, 45%)",
    },
    {
      name: "教育背景",
      value: Math.round(data.educationMatch),
      color:
        theme === "dark" ? "hsl(47.9, 95.8%, 53.1%)" : "hsl(47, 96%, 53%)",
    },
    {
      name: "综合评分",
      value: Math.round(data.overallScore),
      color: theme === "dark" ? "hsl(262.1, 83.3%, 57.8%)" : "hsl(262, 83%, 58%)",
    },
  ];

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={300}>
        <RechartsBarChart data={chartData} layout="vertical">
          <CartesianGrid
            strokeDasharray="3 3"
            className="stroke-muted"
            stroke="hsl(var(--border))"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            className="text-xs"
            tick={{
              fill: "hsl(var(--muted-foreground))",
              fontSize: 11,
            }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={80}
            className="text-xs"
            tick={{
              fill: "hsl(var(--muted-foreground))",
              fontSize: 12,
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
              color: "hsl(var(--card-foreground))",
              fontSize: "12px",
            }}
            formatter={(value: number) => [`${value} 分`, "评分"]}
          />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={24}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              style={{
                fill: "hsl(var(--foreground))",
                fontSize: 12,
                fontWeight: 600,
              }}
              formatter={(value: number) => `${value}`}
            />
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
