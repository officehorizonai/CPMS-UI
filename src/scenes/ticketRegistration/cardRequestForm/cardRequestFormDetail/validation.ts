const rules = {
  cardKind: [{ required: true }],
  actionType: [{ required: true }],
  date: [{ required: true }],
  content: [{ max: 2000 }]
}

export default rules
