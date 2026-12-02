import { L } from '@lib/abpUtility'
import { renderDateTime } from '@lib/helper'

const SystemColumn = {
  title: L('SYSTEM'),
  dataIndex: 'lastModificationTime',
  key: 'lastModificationTime',
  width: 180,
  readonly: true,
  render: (lastModificationTime, row) => {
    return (
      <div className="text-muted small ml-2">
        {row.lastModificationTime ? (
          <div className="text-muted small ml-2">
            <div>
              {L('UPDATE') + L(': ') + row.lastModifierUser?.displayName}
              <br />
              {lastModificationTime ? renderDateTime(lastModificationTime) : null}
            </div>
          </div>
        ) : (
          <div className="text-muted small ml-2">
            <div>
              {row?.creatorUser && L('CREATE') + L(': ') + row?.creatorUser?.displayName}
              <br />
              {row.creationTime ? renderDateTime(row.creationTime) : null}
            </div>
          </div>
        )}
      </div>
    )
  }
}

export const columnCreate = {
  title: L('SYSTEM_CREATE'),
  dataIndex: 'creationTime',
  key: 'creationTime',
  width: 140,
  readonly: true,
  render: (creationTime, row) => {
    return (
      <div className="text-muted small ml-2">
        <div>
          {row?.creatorUserName ?? row?.creatorUser?.displayName}
          <br />
          {creationTime ? renderDateTime(creationTime) : null}
        </div>
      </div>
    )
  }
}

export const columnUpdate = {
  title: L('SYSTEM_UPDATE'),
  dataIndex: 'lastModificationTime',
  key: 'lastModificationTime',
  width: 100,
  readonly: true,
  render: (lastModificationTime, row) => {
    return (
      <div className="text-muted small ml-2">
        <div>
          {row.lastModifierUser?.displayName}
          <br />
          {lastModificationTime ? renderDateTime(lastModificationTime) : null}
        </div>
      </div>
    )
  }
}

export default SystemColumn
