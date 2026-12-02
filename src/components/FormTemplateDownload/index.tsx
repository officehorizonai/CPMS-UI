import React from 'react'
import { Button } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import * as XLSX from 'xlsx'
import { L, LOrDefault } from '@lib/abpUtility'

// Form mẫu trên màn chi tiết phiếu phía khách thuê (R7–R10).
// Form mẫu = file Excel gồm đúng các bảng nhập liệu của module (mỗi bảng 1 sheet, chỉ có dòng tiêu đề).
// Khách thuê tải về, điền rồi đính kèm vào phần Tài liệu. File được tạo ngay trên trình duyệt, BE không thay đổi.
// Khi sửa cột của bảng trên màn hình, sửa luôn cấu hình tương ứng bên dưới.

interface TemplateColumn {
  title: string // key bản dịch, giống tiêu đề cột trên bảng
  width?: number
}

interface TemplateSheet {
  title: string // key bản dịch, giống tiêu đề bảng trên màn chi tiết
  columns: TemplateColumn[]
}

const staffColumns: TemplateColumn[] = [
  { title: 'STT', width: 6 },
  { title: 'WORKER_NAME', width: 25 },
  { title: 'WORKER_POSITION', width: 20 },
  { title: 'WORKER_CCCD', width: 18 },
  { title: 'WORKER_GENDER', width: 10 },
  { title: 'WORKER_NOTE', width: 30 }
]

export const formTemplates: Record<string, { fileName: string; sheets: TemplateSheet[] }> = {
  // Vận chuyển vào / ra: bảng "Thông tin vật tư" (transportDetail/columnAsset.tsx)
  transport: {
    fileName: 'Form_mau_Van_chuyen',
    sheets: [
      {
        title: 'TRANS_INFO_ASSET',
        columns: [
          { title: 'TRANSPORT_ASSETS_NAME', width: 25 },
          { title: 'TRANSPORT_SIZE_AND_TYPE', width: 20 },
          { title: 'TRANSPORT_ASSETS_QUANTITY', width: 10 },
          { title: 'TRANSPORT_ASSETS_UNIT_CACULATE', width: 12 },
          { title: 'TRANSPORT_ASSET_DESCRIPTION', width: 30 }
        ]
      }
    ]
  },
  // Thi công ngắn hạn: "Danh sách công nhân" + "Các thiết bị điện được sử dụng" (renovationDetail)
  renovation: {
    fileName: 'Form_mau_Thi_cong_ngan_han',
    sheets: [
      { title: 'RENOVATION_STAFF_INFO', columns: staffColumns },
      {
        title: 'ELECTRIC_ITEM_INFO',
        columns: [
          { title: 'STT', width: 6 },
          { title: 'ITEM_ELECTRIC_NAME', width: 30 },
          { title: 'WORKER_NOTE', width: 30 }
        ]
      }
    ]
  },
  // Thi công dài hạn: "Danh sách công nhân" (contrucsitonDetail/columnStaff.tsx)
  construction: {
    fileName: 'Form_mau_Thi_cong_dai_han',
    sheets: [{ title: 'CONSTRUCTION_INFO_STAFF', columns: staffColumns }]
  }
}

// Tên sheet Excel: tối đa 31 ký tự, không chứa : \ / ? * [ ]
const toSheetName = (title: string, index: number, used: Set<string>) => {
  let name = (title || `Sheet${index + 1}`)
    .replace(/[:\\/?*[\]]/g, ' ')
    .trim()
    .slice(0, 31)
  if (!name || used.has(name)) name = `${name.slice(0, 28)} ${index + 1}`.trim()
  used.add(name)
  return name
}

export const downloadFormTemplate = (template: keyof typeof formTemplates) => {
  const config = formTemplates[template]
  if (!config) return

  const workbook = XLSX.utils.book_new()
  const usedNames = new Set<string>()
  config.sheets.forEach((sheet, index) => {
    const header = sheet.columns.map((col) => L(col.title))
    const worksheet = XLSX.utils.aoa_to_sheet([header])
    worksheet['!cols'] = sheet.columns.map((col) => ({ wch: col.width ?? 20 }))
    XLSX.utils.book_append_sheet(workbook, worksheet, toSheetName(L(sheet.title), index, usedNames))
  })
  XLSX.writeFile(workbook, `${config.fileName}.xlsx`)
}

interface Props {
  template: keyof typeof formTemplates
}

const FormTemplateDownload: React.FC<Props> = ({ template }) => (
  <Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => downloadFormTemplate(template)}>
    {LOrDefault('DOWNLOAD_FORM_TEMPLATE', 'Tải form mẫu')}
  </Button>
)

export default FormTemplateDownload
