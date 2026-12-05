-- json.xlsx is the source of truth.

IF OBJECT_ID(N'dbo.json_order', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.json_order (
        jsonString nvarchar(max) NOT NULL,
        created_at datetime2(3) NOT NULL,
        id int NOT NULL,
        status int NOT NULL,
        CONSTRAINT PK_json_order PRIMARY KEY (id)
    );
END
GO
