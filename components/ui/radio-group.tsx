"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { Circle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Dictionary } from "@/types/dictionary"

export interface RadioGroupProps extends React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> {
  dict?: Dictionary;
}

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  RadioGroupProps
>(({ className, dict, required, onValueChange, value, ...props }, ref) => {
  // Create a ref for the hidden input
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleValueChange = (newValue: string) => {
    if (inputRef.current) {
      inputRef.current.setCustomValidity('');
    }
    if (onValueChange) onValueChange(newValue);
  };

  const handleInvalid = (e: React.InvalidEvent<HTMLInputElement>) => {
    if (required && !value && dict) {
      e.target.setCustomValidity(dict?.form.validation.radioRequired || '');
    }
  };

  return (
    <div className="relative">
      <input
        type="text"
        ref={inputRef}
        required={required}
        value={value || ''}
        onChange={() => { }}
        onInvalid={handleInvalid}
        className="sr-only"
        tabIndex={-1}
        style={{ position: 'absolute', pointerEvents: 'none' }}
      />
      <RadioGroupPrimitive.Root
        className={cn("grid gap-2", className)}
        value={value}
        onValueChange={handleValueChange}
        {...props}
        ref={ref}
      />
    </div>
  )
})
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "aspect-square h-4 w-4 rounded-full border border-primary text-primary shadow focus:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-3.5 w-3.5 fill-primary" />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName

export { RadioGroup, RadioGroupItem }
