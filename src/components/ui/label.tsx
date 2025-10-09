import React from "react";
import { cn } from "../../lib/cn";

type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;

export const Label = ({ className, ...props }: LabelProps) => {
  return <label className={cn("text-sm font-medium text-slate-600", className)} {...props} />;
};
