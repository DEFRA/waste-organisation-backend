import { readFile } from 'node:fs/promises'
import JSZip from 'jszip'

const columnNumber = (letters) => [...letters].reduce((total, character) => total * 26 + character.charCodeAt(0) - 64, 0)

const columnsInReference = (reference) => {
  const match = reference.match(/^([A-Z]+)\d+(?::([A-Z]+)\d+)?$/)
  if (!match) {
    return []
  }
  const start = columnNumber(match[1])
  const end = match[2] ? columnNumber(match[2]) : start
  return Array.from({ length: end - start + 1 }, (_, offset) => start + offset)
}

const columnsInSqref = (sqref) => sqref.split(/\s+/).flatMap(columnsInReference)

const listColumnsInSheet = (xml) => {
  const columns = new Set()
  for (const tag of xml.matchAll(/<dataValidation\b([^>]*?)\/?>/g)) {
    if (!tag[1].includes('type="list"')) {
      continue
    }
    const sqref = tag[1].match(/\bsqref="([^"]+)"/)
    for (const column of columnsInSqref(sqref?.[1] ?? '')) {
      columns.add(column)
    }
  }
  for (const block of xml.matchAll(/<x14:dataValidation\b([^>]*)>([\s\S]*?)<\/x14:dataValidation>/g)) {
    if (!block[1].includes('type="list"')) {
      continue
    }
    const sqref = block[2].match(/<xm:sqref>([^<]+)<\/xm:sqref>/)
    for (const column of columnsInSqref(sqref?.[1] ?? '')) {
      columns.add(column)
    }
  }
  return columns
}

const sheetFiles = (workbookXml, relationshipsXml) => {
  const targets = new Map()
  for (const relationship of relationshipsXml.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = relationship[1].match(/\bId="([^"]+)"/)?.[1]
    const target = relationship[1].match(/\bTarget="([^"]+)"/)?.[1]
    if (id && target) {
      targets.set(id, target.replace(/^\//, '').replace(/^(?!xl\/)/, 'xl/'))
    }
  }
  const sheets = new Map()
  for (const sheet of workbookXml.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const name = sheet[1].match(/\bname="([^"]+)"/)?.[1]
    const id = sheet[1].match(/\br:id="([^"]+)"/)?.[1]
    const file = id && targets.get(id)
    if (name && file) {
      sheets.set(name, file)
    }
  }
  return sheets
}

export const dropdownColumnsFromXml = (workbookXml, relationshipsXml, worksheetXml) => {
  const columns = new Set()
  for (const [name, file] of sheetFiles(workbookXml, relationshipsXml)) {
    const xml = worksheetXml.get(file)
    if (!xml) {
      continue
    }
    for (const column of listColumnsInSheet(xml)) {
      columns.add(`${name}:${column}`)
    }
  }
  return columns
}

export const dropdownListsFromCells = (cellAt) => {
  const lists = new Map()
  for (let column = 1; column <= 40; column += 1) {
    const header = String(cellAt(2, column) ?? '').trim()
    if (!header) {
      continue
    }
    const values = []
    for (let row = 3; row <= 200; row += 1) {
      const value = String(cellAt(row, column) ?? '').trim()
      if (!value) {
        break
      }
      values.push(value)
    }
    if (values.length > 0) {
      lists.set(header, values)
    }
  }
  return lists
}

export const dropdownColumnsFromWorkbook = async (workbookPath) => {
  const zip = await JSZip.loadAsync(await readFile(workbookPath))
  const text = async (name) => zip.file(name)?.async('string')
  const workbookXml = await text('xl/workbook.xml')
  const relationshipsXml = await text('xl/_rels/workbook.xml.rels')
  const worksheetXml = new Map()
  for (const file of Object.keys(zip.files)) {
    if (file.startsWith('xl/worksheets/sheet') && file.endsWith('.xml')) {
      worksheetXml.set(file, await text(file))
    }
  }
  return dropdownColumnsFromXml(workbookXml ?? '', relationshipsXml ?? '', worksheetXml)
}
