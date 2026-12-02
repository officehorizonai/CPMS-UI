import React from 'react'
import DOMPurify from 'dompurify'

/**
 * Sanitizes an HTML string using DOMPurify to prevent XSS vulnerabilities.
 */
export const sanitizeHTML = (html?: string | null): string => {
  return DOMPurify.sanitize(html || '')
}

interface SafeHTMLProps extends React.HTMLAttributes<HTMLElement> {
  html?: string | null
  as?: keyof JSX.IntrinsicElements
}

/**
 * Reusable component to safely render HTML content with DOMPurify sanitization.
 */
const SafeHTML: React.FC<SafeHTMLProps> = ({
  html,
  as: Tag = 'div',
  ...props
}) => {
  const Component = Tag as any
  return (
    <Component
      {...props}
      dangerouslySetInnerHTML={{
        __html: sanitizeHTML(html)
      }}
    />
  )
}

export default SafeHTML
