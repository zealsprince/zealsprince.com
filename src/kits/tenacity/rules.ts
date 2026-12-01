// Rules as they stood in the violation mappings table, with the field written
// at the head of the expression. The resources are made up for the demo, in
// the shape Cloud Custodian reports them.

export interface Example {
  id: string
  title: string
  expression: string
  resource: Record<string, unknown>
}

export const EXAMPLES: Example[] = [
  {
    id: 'rds-001',
    title: 'RDS Backup Retention Period Less than 30 Days',
    expression: 'BackupRetentionPeriod NUMBER IS_LESS_THAN 30',
    resource: {
      DBInstanceIdentifier: 'orders',
      Engine: 'postgres',
      BackupRetentionPeriod: 7,
      StorageEncrypted: true,
    },
  },
  {
    id: 'elasticache-001',
    title: 'ElastiCache Authentication Token Disabled',
    expression: 'Engine STRING IS redis AND TransitEncryptionEnabled BOOLEAN IS FALSE',
    resource: {
      CacheClusterId: 'sessions',
      Engine: 'redis',
      TransitEncryptionEnabled: false,
    },
  },
  {
    id: 'security-group-002',
    title: 'EC2 Instance FTP (20) Port Open to Public',
    expression: 'MatchedIpPermissions ARRAY FOR_EACH FromPort NUMBER IS 20',
    resource: {
      GroupName: 'legacy-transfer',
      MatchedIpPermissions: [
        { IpProtocol: 'tcp', FromPort: 443, ToPort: 443 },
        { IpProtocol: 'tcp', FromPort: 20, ToPort: 21 },
      ],
    },
  },
  {
    id: 'dynamodb-002',
    title: 'DynamoDB KMS Encryption not using CMK',
    expression: 'tenacity-ctrl:KeyInfo MISSING OR tenacity-ctrl:KeyInfo MAP WHERE KeyManager STRING IS_NOT CUSTOMER',
    resource: {
      'TableName': 'events',
      'tenacity-ctrl:KeyInfo': { KeyManager: 'AWS', KeyState: 'Enabled' },
    },
  },
  {
    id: 'account-017',
    title: 'AWS GuardDuty must be enabled',
    expression: 'c7n:guard-duty MAP WHERE Detector MAP WHERE Status STRING IS DISABLED',
    resource: {
      'account_name': 'sandbox',
      'c7n:guard-duty': {
        Detector: { Status: 'ENABLED', FindingPublishingFrequency: 'SIX_HOURS' },
      },
    },
  },
  {
    id: 'docdb-001',
    title: 'AWS DocDB Cluster Security Group must not be open to a large scope',
    expression: 'tenacity-ctrl:SecurityGroups ARRAY FOR_EACH IpPermissions ARRAY FOR_EACH IpRanges ARRAY FOR_EACH CidrIp STRING BEGINS_WITH 0.0.0.0',
    resource: {
      'DBClusterIdentifier': 'catalogue',
      'tenacity-ctrl:SecurityGroups': [
        {
          GroupName: 'catalogue-db',
          IpPermissions: [
            { FromPort: 27017, IpRanges: [{ CidrIp: '10.0.0.0/16' }, { CidrIp: '0.0.0.0/0' }] },
          ],
        },
      ],
    },
  },
]
