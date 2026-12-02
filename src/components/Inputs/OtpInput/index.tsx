// OtpInput.jsx
import { useRef } from 'react'
import { Input } from 'antd'

interface OtpInputProps {
  value?: string
  onChange?: (value: string) => void
  length?: number
}

export default function OtpInput({ value = '', onChange, length = 6 }: OtpInputProps) {
  const inputsRef = useRef<any[]>([])

  const updateValue = (char, idx) => {
    // Tạo mảng ký tự từ value hiện tại
    const arr = value.split('').slice(0, length)
    // Thay thế ký tự tại vị trí idx
    arr[idx] = char
    // Đảm bảo độ dài đúng
    const newVal = arr.join('').padEnd(length, '')
    onChange?.(newVal)
  }

  const handleChange = (e, idx) => {
    // Lấy ký tự cuối cùng vừa nhập
    const val = e.target.value.replace(/\D/g, '')
    const char = val.slice(-1) || ''
    updateValue(char, idx)

    // Force update để ép re-render, đảm bảo focus hoạt động

    if (val && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus()
    }
  }

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !value[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    const pasteData = e.clipboardData.getData('Text').replace(/\D/g, '').slice(0, length)
    if (pasteData.length > 0) {
      onChange?.(pasteData.padEnd(length, ''))
      // focus cuối chuỗi
      inputsRef.current[Math.min(pasteData.length, length) - 1]?.focus()
      e.preventDefault()
    }
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, width: '100%' }} onPaste={handlePaste}>
      {Array.from({ length }).map((_, idx) => (
        <Input
          key={idx}
          maxLength={1}
          inputMode="numeric"
          value={value[idx] || ''}
          onInput={(e) => handleChange(e, idx)}
          onKeyDown={(e) => handleKeyDown(e, idx)}
          onFocus={(e) => e.target.select()}
          ref={(el) => (inputsRef.current[idx] = el)}
          style={{
            width: 40,
            height: 40,
            textAlign: 'center',
            fontSize: 18
          }}
        />
      ))}
    </div>
  )
}
