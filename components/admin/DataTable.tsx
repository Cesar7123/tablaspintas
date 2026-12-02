"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export function DataTable({
  title,
  description,
  columns,
  rows,
  loading = false,
  emptyLabel = "Sin registros.",
  className,
  mobileStacked = false,
}: {
  title?: string;
  description?: string;
  columns: string[];
  rows: React.ReactNode[][];
  loading?: boolean;
  emptyLabel?: string;
  className?: string;
  mobileStacked?: boolean;
}) {
  return (
    <Card className={cn(className)}>
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      <CardContent className={cn("px-2 pb-2", title ? "pt-0" : "pt-2")}>
        <Table className={mobileStacked ? "max-sm:block" : undefined}>
          <TableHeader className={mobileStacked ? "max-sm:hidden" : undefined}>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className={mobileStacked ? "max-sm:block" : undefined}>
            {loading ? (
              Array.from({ length: 4 }).map((_, rowIndex) => (
                <TableRow
                  key={`skeleton-${rowIndex}`}
                  className={cn(
                    "hover:bg-transparent",
                    mobileStacked && "max-sm:mb-3 max-sm:block max-sm:rounded-lg max-sm:border",
                  )}
                >
                  {columns.map((column) => (
                    <TableCell
                      key={column}
                      data-label={mobileStacked ? column : undefined}
                      className={cn(
                        mobileStacked &&
                          "max-sm:block max-sm:px-3 max-sm:py-2 max-sm:before:mr-3 max-sm:before:font-subtitle max-sm:before:text-[10px] max-sm:before:uppercase max-sm:before:tracking-[1px] max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]",
                      )}
                    >
                      {mobileStacked && (
                        <span className="sr-only sm:hidden">{column}: </span>
                      )}
                      <Skeleton className="h-4 w-full max-w-32" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length ? (
              rows.map((row, rowIndex) => (
                <TableRow
                  key={rowIndex}
                  className={cn(
                    mobileStacked && "max-sm:mb-3 max-sm:block max-sm:rounded-lg max-sm:border",
                  )}
                >
                  {row.map((cell, cellIndex) => (
                    <TableCell
                      key={cellIndex}
                      data-label={mobileStacked ? columns[cellIndex] : undefined}
                      className={cn(
                        mobileStacked &&
                          "max-sm:block max-sm:px-3 max-sm:py-2 max-sm:before:mr-3 max-sm:before:font-subtitle max-sm:before:text-[10px] max-sm:before:uppercase max-sm:before:tracking-[1px] max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]",
                      )}
                    >
                      {mobileStacked && (
                        <span className="sr-only sm:hidden">{columns[cellIndex]}: </span>
                      )}
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  {emptyLabel}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
