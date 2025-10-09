import React, { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";

type DialogContextValue = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

type DialogProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

export const Dialog = ({ open, onOpenChange, children }: DialogProps) => {
  return <DialogContext.Provider value={{ open, onOpenChange }}>{children}</DialogContext.Provider>;
};

type DialogContentProps = React.HTMLAttributes<HTMLDivElement>;

export const DialogContent = ({ className, children, ...props }: DialogContentProps) => {
  const ctx = useContext(DialogContext);
  if (!ctx || !ctx.open) return null;

  const content = (
    <div className="dialog-overlay" onClick={() => ctx.onOpenChange?.(false)}>
      <div
        className={cn(
          "dialog-content",
          className
        )}
        onClick={(event) => event.stopPropagation()}
        {...props}
      >
        {children}
      </div>
    </div>
  );

  return createPortal(content, document.body);
};

type DialogHeaderProps = React.HTMLAttributes<HTMLDivElement>;

export const DialogHeader = ({ className, ...props }: DialogHeaderProps) => {
  return <div className={cn("space-y-1 text-left", className)} {...props} />;
};

export const DialogTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
  return <h2 className={cn("text-lg font-semibold", className)} {...props} />;
};

export const DialogDescription = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
};

export const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  return <div className={cn("mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
};
