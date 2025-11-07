"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import ImageUploadCell from "@/components/image-upload-cell"

interface SpreadsheetGridProps {
  supabase: any
  tableName: string
  data: any[]
  columns: string[]
  onDataUpdate: () => void
}

export default function SpreadsheetGrid({ supabase, tableName, data, columns, onDataUpdate }: SpreadsheetGridProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null)
  const [editValue, setEditValue] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const isImageColumn = (colName: string) => {
    const lowerName = colName.toLowerCase()
    return (
      lowerName.includes("image") ||
      lowerName.includes("photo") ||
      lowerName.includes("picture") ||
      lowerName.includes("img")
    )
  }

  const handleCellClick = (row: number, col: string) => {
    const value = data[row]?.[col]
    // Don't edit image columns with text input
    if (isImageColumn(col) && value) {
      return
    }
    setEditingCell({ row, col })
    setEditValue(String(value || ""))
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  const handleSave = async (row: number, col: string) => {
    try {
      const rowData = data[row]
      const rowId = rowData.id

      await supabase
        .from(tableName)
        .update({ [col]: editValue })
        .eq("id", rowId)

      setEditingCell(null)
      onDataUpdate()
    } catch (error) {
      console.error("Error saving cell:", error)
    }
  }

  const handleDeleteRow = async (row: number) => {
    if (!confirm("Are you sure you want to delete this row?")) {
      return
    }

    try {
      const rowData = data[row]
      const rowId = rowData.id

      await supabase.from(tableName).delete().eq("id", rowId)

      onDataUpdate()
    } catch (error) {
      console.error("Error deleting row:", error)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent, row: number, col: string) => {
    if (e.key === "Enter") {
      handleSave(row, col)
    } else if (e.key === "Escape") {
      setEditingCell(null)
    }
  }

  if (columns.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-gray-600">No data available in this table</p>
      </Card>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full border-collapse bg-white">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 whitespace-nowrap w-16">Delete</th>
            {columns.map((col) => (
              <th key={col} className="px-4 py-3 text-left text-sm font-semibold text-gray-900 whitespace-nowrap">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-gray-500">
                No records found
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-center">
                  <Button
                    onClick={() => handleDeleteRow(rowIndex)}
                    variant="outline"
                    size="sm"
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                  >
                    Delete
                  </Button>
                </td>
                {columns.map((col) => {
                  const value = row[col]
                  const isImageCol = isImageColumn(col)
                  const isEditing = editingCell?.row === rowIndex && editingCell?.col === col

                  return (
                    <td
                      key={`${rowIndex}-${col}`}
                      className="px-4 py-3 text-sm cursor-pointer"
                      onClick={() => handleCellClick(rowIndex, col)}
                    >
                      {isImageCol ? (
                        <ImageUploadCell
                          supabase={supabase}
                          tableName={tableName}
                          rowId={row.id}
                          columnName={col}
                          currentValue={value}
                          onUploadSuccess={onDataUpdate}
                        />
                      ) : isEditing ? (
                        <Input
                          ref={inputRef}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={() => handleSave(rowIndex, col)}
                          onKeyDown={(e) => handleKeyDown(e, rowIndex, col)}
                          className="w-full px-2 py-1 border border-blue-500 rounded"
                          autoFocus
                        />
                      ) : (
                        <span className="text-gray-900 break-words max-w-xs inline-block">{value || "—"}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
